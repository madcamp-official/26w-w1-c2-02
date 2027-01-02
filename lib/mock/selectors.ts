import type { MockData } from "./types";
export function mean(values: (number | null)[]) {
  const scores = values.filter(x => x !== null);
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
}
export const stars = (score: number | null) => score === null ? "미평가" : "★ " + score.toFixed(1);
export const active = (data: MockData) => data.criteria.filter(c => c.isActive);
export const categories = (data: MockData) => Array.from(new Set(data.places.map(p => p.category || "미분류")));
export function summarize(data: MockData, period = "") {
  return data.places.map(place => {
    const visits = data.visitsByPlace[place.id].filter(v => v.visited_on.startsWith(period));
    const ratings = visits.flatMap(v => data.ratingsByVisit[v.id]);
    const scores = active(data).map(c => ({
      ...c,
      score: mean(ratings.filter(r => r.criterionId === c.id).map(r => r.score))
    }));
    return {
      place,
      visits,
      scores,
      average: mean(scores.map(c => c.score)),
      last: visits[0]?.visited_on ?? ""
    };
  });
}
export type Summary = ReturnType<typeof summarize>[number];
