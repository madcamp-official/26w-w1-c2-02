import type { PlaceSummary } from "./places.ts";

// 목록 위에 보이는 정렬 기준. 첫 번째가 기본값입니다.
export const SORTS = [
  { value: "saved", label: "최근 저장 순" },
  { value: "rating", label: "최근 평점 높은 순" },
  { value: "visited", label: "최근 방문 순" },
  { value: "records", label: "메모 많은 순" },
] as const;

export type Sort = (typeof SORTS)[number]["value"];

// 고른 기준을 기억하는 쿠키 이름. 서버도 읽을 수 있어 처음부터 정렬된 목록을 보여 줍니다.
export const SORT_COOKIE = "place-sort";

export function toSort(value: string | undefined): Sort {
  return SORTS.find((sort) => sort.value === value)?.value ?? "saved";
}

// 평점이나 방문 기록이 없는 식당은 뒤로 갑니다.
const compare: Record<Sort, (a: PlaceSummary, b: PlaceSummary) => number> = {
  saved: () => 0,
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
  visited: (a, b) =>
    (b.lastVisit?.visited_on ?? "").localeCompare(a.lastVisit?.visited_on ?? "") ||
    (b.lastVisit?.id ?? 0) - (a.lastVisit?.id ?? 0), // 같은 날이면 나중에 남긴 기록이 먼저
  records: (a, b) => b.recordCount - a.recordCount,
};

// places는 최근 저장 순이어야 합니다. 기준이 같은 식당끼리는 그 순서를 유지합니다.
export function sortPlaces(places: PlaceSummary[], sort: Sort): PlaceSummary[] {
  return [...places].sort(compare[sort]);
}
