import { active, mean, summarize } from "./selectors.ts";
import type { MockData } from "./types";
function count(keys: string[]) {
  const totals = new Map<string, number>();
  for (const key of keys) totals.set(key, (totals.get(key) ?? 0) + 1);
  return Array.from(totals.entries());
}
export function statistics(data: MockData, period: string) {
  const rows = summarize(data, period);
  const visited = rows.filter(r => r.visits.length);
  const events = visited.flatMap(r => r.visits.map(v => ({
    place: r.place,
    visit: v
  })));
  const ratings = events.flatMap(e => data.ratingsByVisit[e.visit.id]);
  return {
    rows,
    visited,
    total: events.length,
    food: count(events.map(e => e.place.category || "미분류")),
    regions: count(events.map(e => e.place.address?.split(/\s+/)[0] || "지역 미상")),
    trend: count(events.map(e => e.visit.visited_on.slice(0, period.length === 7 ? 10 : 7))).sort(),
    averages: active(data).map(c => ({
      ...c,
      score: mean(ratings.filter(r => r.criterionId === c.id).map(r => r.score))
    })),
    frequent: visited.slice().sort((a, b) => b.visits.length - a.visits.length).slice(0, 3),
    highest: visited.filter(r => r.average !== null).sort((a, b) => b.average! - a.average!).slice(0, 3)
  };
}
