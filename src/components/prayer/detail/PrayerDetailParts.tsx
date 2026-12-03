import type { AppIconName } from "@/components/ui/app-icon";
import type { ReactNode } from "react";
import { View } from "react-native";
import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  Empty,
  FadeInList,
} from "../../ui";
import { ProgressBar } from "../../ui/progress-bar";
import { formatPrayerDate } from "../../../services/prayerMapper";
import type { PrayerTopicDto } from "../../../types/prayerApi";
import { styles } from "./prayerDetailStyles";

export type TabKey = "pray" | "answers" | "status";

export interface PrayerItemData {
  category: string;
  title: string;
  author: string;
  text: string;
  answer?: string;
  /** 서버 날짜가 없으면 비운다. */
  when?: string;
  urgent?: boolean;
}

/** 기도 탭: 기도할 제목만 보인다(응답은 응답 탭에만). */
export function PrayerPanel({
  empty,
  urgent,
  progress,
}: {
  empty: boolean;
  urgent: readonly PrayerItemData[];
  progress: readonly PrayerItemData[];
}) {
  if (empty) {
    return (
      <EmptyMessage
        icon="hands-pray"
        title="기도할 제목이 없어요"
        desc="새 기도제목이 승인되면 여기에 보여요."
      />
    );
  }

  return (
    <FadeInList style={styles.stack}>
      {urgent.length > 0 ? (
        <Section title="긴급 기도제목">
          {urgent.map((item) => (
            <PrayerItem key={item.title} item={item} />
          ))}
        </Section>
      ) : null}
      {progress.length > 0 ? (
        <Section title="진행 중 기도제목">
          {groupPrayerItemsByCategory(progress).map((group) => (
            <View key={group.category} style={styles.categoryGroup}>
              <View
                accessibilityRole="header"
                style={styles.categoryHeader}
                testID="prayer-category-header"
              >
                <AppText variant="label" weight="semibold">
                  {group.category}
                </AppText>
                <AppText variant="caption" tone="muted" weight="semibold">
                  {group.items.length}
                </AppText>
                <View style={styles.categoryLine} />
              </View>
              {group.items.map((item, index) => (
                <PrayerItem key={`${item.title}-${index}`} item={item} />
              ))}
            </View>
          ))}
        </Section>
      ) : null}
    </FadeInList>
  );
}

/**
 * 진행 중 기도제목을 카테고리 이름순으로 묶는다. 같은 카테고리 안에서는 서버 순서를 지킨다.
 */
export function groupPrayerItemsByCategory(
  items: readonly PrayerItemData[],
): { category: string; items: PrayerItemData[] }[] {
  const groups = new Map<string, PrayerItemData[]>();
  for (const item of items) {
    const list = groups.get(item.category);
    if (list) list.push(item);
    else groups.set(item.category, [item]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "ko"))
    .map(([category, list]) => ({ category, items: list }));
}

/** 응답완료 기도제목을 응답 카드 값으로. 날짜는 응답일 우선. */
export function toAnswerItem(topic: PrayerTopicDto): PrayerItemData {
  return {
    category: topic.categoryName || "일반",
    title: topic.title,
    author: topic.writerName || "성도",
    text: topic.content,
    answer: topic.answerContent || undefined,
    when: formatPrayerDate(topic.answeredAt ?? topic.createdAt),
  };
}

export function AnswersPanel({
  empty,
  items,
  onShowAll,
}: {
  empty: boolean;
  items: readonly PrayerItemData[];
  /** 있으면 목록 아래 "응답 전체 보기" 버튼을 둔다. */
  onShowAll?: () => void;
}) {
  if (empty || items.length === 0) {
    return (
      <EmptyMessage
        icon="check-circle"
        title="응답완료된 기도제목이 없어요"
        desc="응답완료된 기도제목이 최신순으로 여기에 보여요."
      />
    );
  }

  return (
    <FadeInList style={styles.stack}>
      {items.map((item, index) => (
        <AnswerItem key={`${item.title}-${index}`} item={item} />
      ))}
      {onShowAll ? (
        <Button
          variant="text"
          onPress={onShowAll}
          testID="prayer-answers-show-all"
        >
          응답 전체 보기
        </Button>
      ) : null}
    </FadeInList>
  );
}

export function StatusPanel({
  empty,
  completedCount,
  pendingCount,
  completionRate,
  completedPeople,
  pendingPeople,
  day,
  period,
}: {
  empty: boolean;
  completedCount: number;
  pendingCount: number;
  completionRate: number;
  completedPeople: readonly string[];
  pendingPeople: readonly string[];
  day: string;
  period: string;
}) {
  const completedText = empty ? "0명" : `${completedCount}명`;
  const pendingText = empty ? "0명" : `${pendingCount}명`;
  const rateText = empty ? "-" : `${completionRate}%`;

  return (
    <View style={styles.stack}>
      <Card style={styles.statusCard}>
        <View style={styles.statusHead}>
          <View style={styles.dayBadge}>
            <AppText variant="body" weight="bold" tone="brand">
              {day}
            </AppText>
            <AppText
              variant="caption"
              weight="bold"
              tone="brand"
              style={styles.timeText}
            >
              {period}
            </AppText>
          </View>
          <View style={styles.statusHeadInfo}>
            <AppText variant="heading">기도 현황</AppText>
            <AppText variant="caption" tone="muted" weight="semibold">
              이번 주 기도 참여 현황이에요
            </AppText>
          </View>
        </View>
        <View style={styles.stats}>
          <Stat label="완료" value={completedText} active />
          <Stat label="미완료" value={pendingText} />
          <Stat label="참여율" value={rateText} />
        </View>
        <ProgressBar
          label="이번 주 참여율"
          value={empty ? 0 : completionRate}
          valueText={rateText}
          testID="prayer-status-progress"
        />
      </Card>

      <Card style={styles.statusCard}>
        <View style={styles.statusListHead}>
          <AppText variant="label" weight="bold">
            기도 완료한 성도
          </AppText>
          <AppText variant="caption" tone="muted" weight="semibold">
            {empty ? 0 : completedPeople.length}명
          </AppText>
        </View>
        {empty ? (
          <EmptyMessage
            compact
            icon="hands-pray"
            title="기도 완료 현황이 없어요"
            desc="기도방 참여자가 생기면 완료 여부가 여기에 보여요."
          />
        ) : (
          completedPeople.map((name) => (
            <PersonRow key={name} name={name} done />
          ))
        )}
        {!empty && pendingPeople.length > 0 ? (
          <>
            <View style={styles.pendingHead}>
              <AppText variant="label" weight="bold">
                아직 완료 전
              </AppText>
              <AppText variant="caption" tone="muted" weight="semibold">
                {pendingPeople.length}명
              </AppText>
            </View>
            {pendingPeople.map((name) => (
              <PersonRow key={name} name={name} />
            ))}
          </>
        ) : null}
      </Card>
    </View>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <AppText variant="body" weight="bold">
        {title}
      </AppText>
      <View style={styles.stackSmall}>{children}</View>
    </View>
  );
}

/** 기도제목 보기 카드. 이름·날짜는 회색 한 줄로 줄인다. */
export function PrayerItem({ item }: { item: PrayerItemData }) {
  return (
    <Card variant="view" style={styles.prayerCard}>
      <View style={styles.prayerTop}>
        <AppText variant="body" weight="bold" style={styles.prayerTitle}>
          {item.title}
        </AppText>
        <View style={styles.chipRow}>
          {item.urgent ? (
            <Badge tone="danger" icon="warning-amber">
              긴급
            </Badge>
          ) : null}
          <Badge tone={item.urgent ? "warning" : "neutral"}>
            {item.category}
          </Badge>
        </View>
      </View>
      <AppText variant="caption" tone="muted" weight="semibold">
        {item.when ? `${item.author} · ${item.when}` : item.author}
      </AppText>
      <AppText variant="label" weight="regular">
        {item.text}
      </AppText>
    </Card>
  );
}

/**
 * 응답 보기 카드. 맨 위에 응답 글을 본문 크기로 두고,
 * 원래 기도제목·내용은 아래 회색 두 줄로 줄인다. 응답 글이 없으면 제목을 크게 둔다.
 */
export function AnswerItem({ item }: { item: PrayerItemData }) {
  const meta = item.when
    ? `${item.author} · ${item.when} 응답`
    : `${item.author} · 응답`;
  return (
    <Card variant="view" style={styles.prayerCard} testID="prayer-answer-card">
      <AppText variant="caption" tone="muted" weight="semibold">
        {meta}
      </AppText>
      <AppText variant="body" weight="semibold">
        {item.answer ?? item.title}
      </AppText>
      <View style={styles.answerDivider} />
      <AppText
        variant="caption"
        tone="muted"
        weight="regular"
        numberOfLines={1}
      >
        {`${item.category} · ${item.title}`}
      </AppText>
      <AppText
        variant="caption"
        tone="muted"
        weight="regular"
        numberOfLines={1}
      >
        {item.text}
      </AppText>
    </Card>
  );
}

export function PersonRow({
  name,
  done = false,
}: {
  name: string;
  done?: boolean;
}) {
  return (
    <View style={styles.personRow}>
      <Avatar name={name} size={30} />
      <AppText variant="label" weight="semibold" style={styles.personName}>
        {name}
      </AppText>
      <Badge
        tone={done ? "info" : "neutral"}
        icon={done ? "check" : "schedule"}
      >
        {done ? "완료" : "대기"}
      </Badge>
    </View>
  );
}

export function Stat({
  label,
  value,
  active = false,
}: {
  label: string;
  value: string;
  active?: boolean;
}) {
  return (
    <View style={[styles.stat, active ? styles.statActive : null]}>
      <AppText variant="caption" tone="muted" weight="semibold">
        {label}
      </AppText>
      <AppText variant="body" weight="bold">
        {value}
      </AppText>
    </View>
  );
}

export function EmptyMessage({
  icon,
  title,
  desc,
  compact,
}: {
  icon: AppIconName;
  title: string;
  desc: string;
  /** 카드 안처럼 좁은 자리: 아이콘 없는 섹션용 회색 상자 한 줄. */
  compact?: boolean;
}) {
  if (compact) return <Empty size="section" title={title} />;
  return <Empty icon={icon} title={title} description={desc} />;
}
