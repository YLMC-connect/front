import { AppIcon } from "@/components/ui/app-icon";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Screen } from "../../src/components/layout/Screen";
import {
  Badge,
  Empty,
  ErrorState,
  FadeInList,
  TopBar,
  UnderlineTabs,
} from "../../src/components/ui";
import { ListRow } from "../../src/components/ui/list-row";
import { theme } from "../../src/constants/theme";
import { queryKeys } from "../../src/lib/queryKeys";
import type {
  MyPageActivityComment,
  MyPageActivityGroup,
  MyPageActivityPost,
} from "../../src/types/mypage";
import {
  fetchMyPageActivityComments,
  fetchMyPageActivityGroups,
  fetchMyPageActivityPosts,
} from "../../src/services/mypageService";

type ActivityTab = "posts" | "comments" | "groups";

const tabs: readonly { key: ActivityTab; label: string }[] = [
  { key: "posts", label: "나눔 게시글" },
  { key: "comments", label: "댓글" },
  { key: "groups", label: "소모임" },
];

function tabOf(value: string | string[] | undefined): ActivityTab {
  const tab = Array.isArray(value) ? value[0] : value;
  if (tab === "comments" || tab === "groups") {
    return tab;
  }
  return "posts";
}

export default function ActivityScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<ActivityTab>(tabOf(params.tab));
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.mypage.activity(),
    queryFn: async () => {
      const [nextPosts, nextComments, nextGroups] = await Promise.all([
        fetchMyPageActivityPosts(),
        fetchMyPageActivityComments(),
        fetchMyPageActivityGroups(),
      ]);
      return {
        posts: nextPosts.items,
        comments: nextComments.items,
        groups: nextGroups.items,
        counts: {
          posts: nextPosts.totalElements,
          comments: nextComments.totalElements,
          groups: nextGroups.totalElements,
        } satisfies Record<ActivityTab, number>,
      };
    },
  });
  const posts: readonly MyPageActivityPost[] = data?.posts ?? [];
  const comments: readonly MyPageActivityComment[] = data?.comments ?? [];
  const groups: readonly MyPageActivityGroup[] = data?.groups ?? [];
  // 탭 이름 옆 개수는 서버가 주는 전체 개수(totalElements)다. 불러오기 전에는 붙이지 않는다.
  const tabItems = tabs.map((tab) => ({
    key: tab.key,
    label: data ? `${tab.label} ${data.counts[tab.key]}` : tab.label,
  }));

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.root}>
        <TopBar title="활동 내역" back onBack={() => router.back()} />
        <UnderlineTabs
          items={tabItems}
          active={activeTab}
          variant="border"
          onChange={(tab) => setActiveTab(tab as ActivityTab)}
        />

        <ScrollView contentContainerStyle={styles.body}>
          {isLoading ? (
            <View style={styles.emptyWrap}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : isError && !data ? (
            <ErrorState
              message="활동 내역을 불러오지 못했어요. 다시 시도해주세요."
              onRetry={() => void refetch()}
            />
          ) : activeTab === "posts" ? (
            posts.length === 0 ? (
              <Empty
                icon="inbox"
                title="작성한 게시글이 없어요"
                description="나눔 탭에서 물품을 등록해보세요."
              />
            ) : (
              <FadeInList>
                {posts.map((post, index) => (
                  <PostRow
                    key={post.id}
                    post={post}
                    last={index === posts.length - 1}
                  />
                ))}
              </FadeInList>
            )
          ) : activeTab === "comments" ? (
            comments.length === 0 ? (
              <Empty
                icon="description"
                title="작성한 댓글이 없어요"
                description="게시글에 따뜻한 댓글을 남겨보세요."
              />
            ) : (
              <FadeInList>
                {comments.map((comment, index) => (
                  <CommentRow
                    key={comment.id}
                    comment={comment}
                    last={index === comments.length - 1}
                  />
                ))}
              </FadeInList>
            )
          ) : groups.length === 0 ? (
            <Empty
              icon="groups"
              title="참여한 소모임이 없어요"
              description="관심 있는 소모임에 참여해보세요."
            />
          ) : (
            <FadeInList>
              {groups.map((group, index) => (
                <GroupRow
                  key={group.id}
                  group={group}
                  last={index === groups.length - 1}
                />
              ))}
            </FadeInList>
          )}
        </ScrollView>
      </View>
    </Screen>
  );
}

function PostRow({ post, last }: { post: MyPageActivityPost; last: boolean }) {
  return (
    <ListRow
      title={post.title}
      meta={post.date}
      thumbnailUri={post.thumbnailUri}
      thumbnailSeed={post.thumb}
      divider={!last}
    >
      <Badge tone={post.tone}>{post.status}</Badge>
    </ListRow>
  );
}

function CommentRow({
  comment,
  last,
}: {
  comment: MyPageActivityComment;
  last: boolean;
}) {
  return (
    <View style={[styles.commentRow, last ? styles.rowLast : null]}>
      <Text style={styles.commentText}>{comment.content}</Text>
      <View style={styles.sourceBox}>
        <AppIcon name="star" size={12} color={theme.colors.textMuted} />
        <Text numberOfLines={1} style={styles.sourceText}>
          {comment.src}
        </Text>
      </View>
      <Text style={styles.date}>{comment.date}</Text>
    </View>
  );
}

function GroupRow({
  group,
  last,
}: {
  group: MyPageActivityGroup;
  last: boolean;
}) {
  return (
    <ListRow
      title={group.name}
      meta={`멤버 ${group.members}명 · ${group.joined} 가입`}
      thumbnailSeed={group.seed}
      divider={!last}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  sourceCaption: {
    paddingHorizontal: 18,
    paddingBottom: 4,
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
  },
  body: {
    flexGrow: 1,
    paddingTop: 12,
    paddingBottom: 16,
  },
  commentRow: {
    paddingHorizontal: theme.layout.screenX,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  date: {
    marginTop: 6,
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
  },
  commentText: {
    color: theme.colors.text,
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
  },
  sourceBox: {
    marginTop: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sourceText: {
    flex: 1,
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
  },
  emptyWrap: {
    paddingHorizontal: 14,
    paddingTop: 72,
    paddingBottom: 80,
  },
});
