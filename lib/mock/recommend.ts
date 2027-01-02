import type { Summary } from "./selectors";
import { distance, type Point } from "./distance.ts";
export function rank(items: Summary[], criterion: number) {
  return items.flatMap(item => {
    const score = criterion ? item.scores.find(c => c.id === criterion)?.score : item.average;
    return score == null ? [] : [{
      ...item,
      score
    }];
  }).sort((a, b) => b.score - a.score);
}

// IA 검증용. 주요 기준 3, 나머지 기준과 직선거리 각 1.
export function recommend(items: Summary[], food: string, main: number, extras: number[], origin?: Point) {
  return items.flatMap(({
    place,
    visits,
    scores
  }) => {
    if (food && (place.category || "미분류") !== food) return [];
    const relevant = scores.filter(c => !main && !extras.length || main === c.id || extras.includes(c.id));
    const rated = relevant.filter(c => c.score !== null);
    if (!rated.length || main && !rated.some(c => c.id === main)) return [];
    const {
      lat,
      lng
    } = place;
    const km = origin && lat !== null && lng !== null ? distance(origin, {
      lat,
      lng
    }) : null;
    let sum = 0,
      total = 0;
    for (const c of rated) {
      const weight = c.id === main ? 3 : 1;
      sum += c.score! * weight;
      total += weight;
    }
    if (km !== null) {
      sum += 5 / (1 + km / 5);
      total++;
    }
    const best = rated.slice().sort((a, b) => b.score! - a.score!)[0];
    return [{
      place,
      visits,
      relevant,
      km,
      score: sum / total,
      reason: main ? rated.find(c => c.id === main)!.name + " 평점을 가장 크게 반영했어요." : "평가한 항목 중 " + best.name + " 점수가 가장 높아요."
    }];
  }).sort((a, b) => b.score - a.score);
}
