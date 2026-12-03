import { useState } from "react";

/**
 * 당겨서 새로고침 스피너는 사용자가 직접 당겼을 때만 켠다.
 *
 * `query.isRefetching` 을 그대로 `refreshing` 에 넘기면 화면에 돌아올 때·저장 뒤 같은
 * 뒤쪽 다시 불러오기에도 스피너가 스스로 켜진다. iOS 는 이때 본문을 스피너 높이만큼 밀어
 * 내리는데, 유리 상단바 화면(위 여백을 contentInset 으로 줌)에서는 그 위치가 틀어져 첫 카드가
 * 상단바 뒤에 숨고, 위로 올리면 새로고침만 다시 걸린다.
 */
export function usePullRefresh(refetch: () => unknown) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    setRefreshing(true);
    void Promise.resolve()
      .then(refetch)
      .catch(() => undefined)
      .finally(() => setRefreshing(false));
  };
  return { refreshing, onRefresh };
}
