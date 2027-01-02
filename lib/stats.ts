// 통계 계산. DB를 직접 읽지 않고, lib/places.ts의 listStatsPlaces가 준 값으로만 계산합니다.

export type StatsPlace = {
  id: number;
  name: string;
  kind: string | null; // 음식 종류(대분류). 직접 입력한 식당은 null입니다.
  lat: number | null;
  lng: number | null;
  visits: StatsVisit[]; // 최근 순
};
export type StatsVisit = {
  visited_on: string;
  ratings: { id: number; is_active: boolean; score: number }[];
};

// 조회 기간. 전체는 "", 연도는 "2027", 월은 "2027-01"입니다. 날짜가 이 글자로 시작하면 그 기간에 들어갑니다.
export type Period = string;

export type Bar = { label: string; count: number };
export type Stats = {
  visitCount: number;
  timeline: Bar[];
  kinds: (Bar & { percent: number })[];
};

const NO_KIND = "분류 없음";
// 상가 데이터의 분류 이름 중 그대로 보여 주면 알아보기 어려운 것만 바꿉니다.
const KIND_LABELS: Record<string, string> = { 비알코올: "카페·음료" };

// 방문한 날짜 목록(최근 순). 같은 날 기록을 여러 번 남겨도 방문은 한 번으로 봅니다.
export function visitDays(place: StatsPlace): string[] {
  return [...new Set(place.visits.map((visit) => visit.visited_on))];
}

export function periodLabel(period: Period): string {
  const [year, month] = period.split("-");
  if (!year) return "전체";
  return month ? `${year}년 ${Number(month)}월` : `${year}년`;
}

// 고를 수 있는 연도와 월. 방문한 적이 있는 기간만, 최근 순으로 나옵니다.
export function listPeriods(places: StatsPlace[]): { years: Period[]; months: Period[] } {
  const dates = places.flatMap(visitDays);
  const unique = (length: number) => [...new Set(dates.map((date) => date.slice(0, length)))].sort().reverse();
  return { years: unique(4), months: unique(7) };
}

// 주소로 받은 기간을 확인합니다. 고를 수 없는 값이면 전체로 봅니다.
export function toPeriod(value: unknown, { years, months }: ReturnType<typeof listPeriods>): Period {
  return [...years, ...months].find((period) => period === value) ?? "";
}

// 기간 안에 방문한 식당만, 그 기간의 기록만 남겨 돌려줍니다. 전체는 방문한 적이 없는 식당도 그대로 둡니다.
export function filterByPeriod(places: StatsPlace[], period: Period): StatsPlace[] {
  if (period === "") return places;
  return places
    .map((place) => ({ ...place, visits: place.visits.filter(({ visited_on }) => visited_on.startsWith(period)) }))
    .filter(({ visits }) => visits.length > 0);
}

export function getStats(places: StatsPlace[], period: Period): Stats {
  const visited = filterByPeriod(places, period).map((place) => ({ kind: place.kind, days: visitDays(place) }));
  const days = visited.flatMap((entry) => entry.days);

  return {
    visitCount: days.length,
    timeline: getTimeline(days, period),
    kinds: getKinds(visited.map(({ kind, days }) => ({ kind, count: days.length })).filter(({ count }) => count > 0), days.length),
  };
}

// 전체는 연도별, 연도는 월별, 월은 일별로 셉니다. 방문이 없는 칸도 0으로 넣습니다.
function getTimeline(days: string[], period: Period): Bar[] {
  if (days.length === 0) return [];
  const count = (prefix: string) => days.filter((day) => day.startsWith(prefix)).length;
  const pad = (value: number) => String(value).padStart(2, "0");

  if (period === "") {
    const years = days.map((day) => Number(day.slice(0, 4)));
    const first = Math.min(...years);
    return Array.from({ length: Math.max(...years) - first + 1 }, (_, index) => ({
      label: `${first + index}년`,
      count: count(String(first + index)),
    }));
  }
  const [year, month] = period.split("-").map(Number);
  const isYear = month === undefined;
  const length = isYear ? 12 : new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length }, (_, index) => ({
    label: `${index + 1}${isYear ? "월" : "일"}`,
    count: count(`${period}-${pad(index + 1)}`),
  }));
}

// 많은 순. 분류 없음은 항상 마지막에 둡니다.
function getKinds(visits: { kind: string | null; count: number }[], total: number): Stats["kinds"] {
  const counts = new Map<string, number>();
  for (const { kind, count } of visits) {
    const label = kind ? (KIND_LABELS[kind] ?? kind) : NO_KIND;
    counts.set(label, (counts.get(label) ?? 0) + count);
  }
  return [...counts]
    .map(([label, count]) => ({ label, count, percent: Math.round((count / total) * 100) }))
    .sort((a, b) => Number(a.label === NO_KIND) - Number(b.label === NO_KIND) || b.count - a.count);
}
