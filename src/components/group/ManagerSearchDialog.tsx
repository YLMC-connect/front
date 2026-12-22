import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSearchGroupManagerCandidates } from "../../hooks/useGroups";
import { communionApiErrorMessages } from "../../constants/apiErrorMessages";
import { theme } from "../../constants/theme";
import { getApiErrorMessage } from "../../lib/apiErrorMessage";
import { directionalParticle } from "../../lib/koreanName";
import type {
  GroupDesiredManager,
  GroupManagerCandidate,
} from "../../types/group";
import { AppIcon } from "../ui/app-icon";
import { AppText } from "../ui/app-text";
import { Button } from "../ui/buttons";
import { ModalFormTextInput } from "../ui/modal-form-layout";
import { MotionPressable } from "../ui/motion";
import { Spinner } from "../ui/spinner";

/** 후보 한 줄: "이름 · 목장". 목장이 없으면 이름만. */
export function managerCandidateLabel(candidate: GroupManagerCandidate) {
  return candidate.mokjangName
    ? `${candidate.userName} · ${candidate.mokjangName}`
    : candidate.userName;
}

/**
 * 희망 담당자 찾기 팝업. 개설 바텀시트 위에 시트를 또 올리지 않으려고 가운데 팝업으로 띄운다.
 * - 키보드에 가리지 않게 화면 위쪽(안전 영역 아래)에 둔다.
 * - 안드로이드 뒤로가기(onRequestClose)는 팝업만 닫는다.
 * - 자동완성 없이 이름 전체를 넣고 [검색]을 눌러야 찾는다.
 */
export function ManagerSearchDialog({
  visible,
  onClose,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (manager: GroupDesiredManager) => void;
}) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      {/* 닫으면 안쪽이 빠져 다시 열 때 빈 상태로 시작한다. */}
      {visible ? (
        <ManagerSearchPanel onClose={onClose} onSelect={onSelect} />
      ) : null}
    </Modal>
  );
}

function ManagerSearchPanel({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (manager: GroupDesiredManager) => void;
}) {
  const insets = useSafeAreaInsets();
  const search = useSearchGroupManagerCandidates();
  const [name, setName] = useState("");
  /** 마지막으로 검색한 이름. 검색하기 전에는 직접 입력 버튼을 보이지 않는다. */
  const [searchedName, setSearchedName] = useState<string>();

  const trimmed = name.trim();
  const runSearch = () => {
    if (!trimmed || search.isPending) return;
    setSearchedName(trimmed);
    search.mutate(trimmed);
  };

  const choose = (manager: GroupDesiredManager) => {
    onSelect(manager);
    onClose();
  };

  const candidates = search.data ?? [];

  return (
    <View
      style={[styles.overlay, { paddingTop: insets.top + theme.spacing["6"] }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="닫기"
        style={StyleSheet.absoluteFill}
        onPress={onClose}
      />
      <View style={styles.panel} testID="manager-search-dialog">
        <View style={styles.header}>
          <AppText variant="heading" style={styles.title}>
            희망 담당자 찾기
          </AppText>
          <MotionPressable
            accessibilityRole="button"
            accessibilityLabel="희망 담당자 찾기 닫기"
            onPress={onClose}
            style={styles.close}
            testID="manager-search-close"
          >
            <AppIcon name="close" size={22} color={theme.colors.textMuted} />
          </MotionPressable>
        </View>

        <View style={styles.searchRow}>
          <ModalFormTextInput
            accessibilityLabel="담당자 이름"
            autoFocus
            autoCorrect={false}
            placeholder="이름 전체를 입력해주세요"
            returnKeyType="search"
            value={name}
            onChangeText={setName}
            onSubmitEditing={runSearch}
            style={styles.input}
            testID="manager-search-input"
          />
          <View style={styles.searchButton}>
            <Button
              variant="secondary"
              onPress={runSearch}
              disabled={!trimmed}
              loading={search.isPending}
              accessibilityLabel="검색"
              testID="manager-search-submit"
            >
              검색
            </Button>
          </View>
        </View>

        {search.isPending ? (
          <View style={styles.statusBox}>
            <Spinner testID="manager-search-loading" />
          </View>
        ) : search.isError ? (
          <AppText variant="label" tone="danger" style={styles.status}>
            {getApiErrorMessage(
              search.error,
              communionApiErrorMessages,
              "검색하지 못했어요. 다시 시도해주세요.",
            )}
          </AppText>
        ) : search.isSuccess && candidates.length === 0 ? (
          <AppText variant="label" tone="muted" style={styles.status}>
            {`'${searchedName}' 이름의 회원을 찾지 못했어요.`}
          </AppText>
        ) : candidates.length > 0 ? (
          <ScrollView
            style={styles.list}
            keyboardShouldPersistTaps="handled"
            testID="manager-search-results"
          >
            {candidates.map((candidate, index) => (
              <Pressable
                key={candidate.userId}
                accessibilityRole="button"
                onPress={() => choose({ kind: "member", ...candidate })}
                style={({ pressed }) => [
                  styles.row,
                  index === candidates.length - 1 ? styles.rowLast : null,
                  pressed ? styles.rowPressed : null,
                ]}
                testID={`manager-candidate-${candidate.userId}`}
              >
                <AppText variant="body">
                  {managerCandidateLabel(candidate)}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <AppText variant="label" tone="muted" style={styles.status}>
            이름 전체를 입력하고 검색을 눌러주세요.
          </AppText>
        )}

        {searchedName && !search.isPending ? (
          <MotionPressable
            accessibilityRole="button"
            onPress={() => choose({ kind: "name", name: searchedName })}
            style={styles.manualButton}
            testID="manager-search-manual"
          >
            <AppText variant="label" tone="brand" weight="semibold">
              {`찾는 분이 없나요? '${searchedName}'${directionalParticle(searchedName)} 입력하기`}
            </AppText>
          </MotionPressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 가운데 팝업이지만 키보드에 가리지 않게 위쪽에 붙인다.
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: theme.spacing["5"],
    backgroundColor: theme.colors.sheetOverlay,
  },
  panel: {
    width: "100%",
    maxWidth: 400,
    borderRadius: theme.radius.lg,
    paddingTop: theme.spacing["5"],
    paddingHorizontal: theme.spacing["5"],
    paddingBottom: theme.spacing["4"],
    backgroundColor: theme.colors.surface,
    ...theme.shadow.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["2"],
    marginBottom: theme.spacing["4"],
  },
  title: { flex: 1 },
  close: {
    width: theme.layout.touchTarget,
    height: theme.layout.touchTarget,
    marginVertical: -theme.spacing["2"],
    marginRight: -theme.spacing["3"],
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["2"],
  },
  input: { flex: 1, marginHorizontal: 0 },
  searchButton: { minWidth: 72 },
  status: {
    paddingVertical: theme.spacing["5"],
    textAlign: "center",
  },
  statusBox: {
    paddingVertical: theme.spacing["5"],
    alignItems: "center",
  },
  list: {
    maxHeight: 260,
    marginTop: theme.spacing["2"],
  },
  row: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: theme.spacing["1"],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowLast: { borderBottomWidth: 0 },
  rowPressed: { backgroundColor: theme.colors.surfaceSubtle },
  manualButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: theme.spacing["1"],
  },
});
