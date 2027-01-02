import type { Visit } from "./places.ts";
import { latestRating } from "./ratings.ts";

export type TrendPoint = { date: string; score: number };
export type Trend = { id: number | null; name: string; points: TrendPoint[] };

// 종합과 항목별 점수 변화. 점수를 매긴 날이 이틀 이상인 것만 돌려줍니다.
// visits는 최근 순이어야 합니다. 같은 날 여러 번 매겼으면 그날의 마지막 점수를 씁니다.
export function getTrends(visits: Visit[], items: { id: number; name: string }[]): Trend[] {
  const collect = (toScore: (visit: Visit) => number | null): TrendPoint[] => {
    const points: TrendPoint[] = [];
    for (const visit of visits) {
      const score = toScore(visit);
      if (score !== null && points.at(-1)?.date !== visit.visited_on) points.push({ date: visit.visited_on, score });
    }
    return points.reverse();
  };
  return [
    { id: null, name: "종합", points: collect((visit) => latestRating([visit])) },
    ...items.map(({ id, name }) => ({
      id,
      name,
      points: collect((visit) => visit.ratings.find((rating) => rating.id === id)?.score ?? null),
    })),
  ].filter(({ points }) => points.length > 1);
}
