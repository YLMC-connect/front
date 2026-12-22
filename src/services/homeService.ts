import { httpHomeDataSource } from "./homeHttpDataSource";
import {
  buildHomeDailyPrayer,
  mapDailyQtToDawnPrayer,
  mapSermonToSundaySermon,
  toWeekdayTopicNumber,
} from "./homeMapper";
import type {
  HomeDailyPrayer,
  HomeDawnPrayer,
  HomeSundaySermon,
} from "../types/home";

/** 최근 주일 설교. 등록된 것이 없으면 null. */
export async function fetchSundaySermon(): Promise<HomeSundaySermon | null> {
  const list = await httpHomeDataSource.fetchSermons({ page: 1, size: 1 });
  const latest = list.content?.[0];
  return latest ? mapSermonToSundaySermon(latest) : null;
}

/** 최근 새벽기도 말씀요약(본문 포함). 등록된 것이 없으면 null. 홈 카드와 말씀요약 화면이 함께 쓴다. */
export async function fetchLatestDawnPrayer(): Promise<HomeDawnPrayer | null> {
  const list = await httpHomeDataSource.fetchDailyQts({ page: 1, size: 1 });
  const latest = list.content?.[0];
  if (!latest) return null;
  let content = latest.content;
  if (!content && latest.id != null) {
    const detail = await httpHomeDataSource
      .fetchDailyQtDetail(latest.id)
      .catch(() => null);
    content = detail?.content ?? null;
  }
  return mapDailyQtToDawnPrayer(latest, content);
}

/** 오늘 요일 기도. 비면 어제부터 거슬러 가장 가까운 지난 요일 기도, 그것도 없으면 null. */
export async function fetchHomeDailyPrayer(
  date: Date = new Date(),
): Promise<HomeDailyPrayer | null> {
  const topics = await httpHomeDataSource.fetchWeekdayPrayers(
    toWeekdayTopicNumber(date),
  );
  return (
    buildHomeDailyPrayer(topics, date) ?? (await findRecentDailyPrayer(date))
  );
}

/**
 * 모든 요일의 기도를 한 번에 받아, 어제부터 6일 전까지 거슬러 가장 가까운 날의 기도를
 * 지난 기도로 돌려준다. 요청이 실패하면 null(카드를 숨긴다).
 */
async function findRecentDailyPrayer(
  date: Date,
): Promise<HomeDailyPrayer | null> {
  const all = await httpHomeDataSource.fetchWeekdayPrayers().catch(() => null);
  if (!all) return null;
  for (let daysAgo = 1; daysAgo <= 6; daysAgo += 1) {
    const past = new Date(date);
    past.setDate(date.getDate() - daysAgo);
    // buildHomeDailyPrayer 가 그날 요일 항목만 고른다
    const prayer = buildHomeDailyPrayer(all, past);
    if (prayer) return { ...prayer, isToday: false };
  }
  return null;
}

export async function fetchDawnPrayerDetail(
  id: number | string,
): Promise<HomeDawnPrayer> {
  const detail = await httpHomeDataSource.fetchDailyQtDetail(id);
  return mapDailyQtToDawnPrayer(detail, detail.content);
}

/** 이전·다음 날짜를 찾을 때 훑는 최근 말씀요약 수. */
const DAWN_NEIGHBOR_PAGE_SIZE = 30;

/** 최근 말씀요약 id 를 날짜순(오래된 것부터)으로. 이전·다음 날짜 화살표가 쓴다. */
export async function fetchRecentDawnPrayerIds(): Promise<number[]> {
  const list = await httpHomeDataSource.fetchDailyQts({
    page: 1,
    size: DAWN_NEIGHBOR_PAGE_SIZE,
  });
  return [...(list.content ?? [])]
    .sort((a, b) => a.qtDate.localeCompare(b.qtDate))
    .map((item) => item.id);
}

/** 바로 이전·다음 날짜 id. 받은 목록 안에 없으면 null 이다(화면은 그쪽 화살표를 비활성으로 둔다). */
export function findDawnPrayerNeighbors(
  ids: readonly number[],
  id: number | string,
): { prevId: number | null; nextId: number | null } {
  const index = ids.findIndex((item) => String(item) === String(id));
  if (index < 0) return { prevId: null, nextId: null };
  return { prevId: ids[index - 1] ?? null, nextId: ids[index + 1] ?? null };
}
