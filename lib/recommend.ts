// 추천 계산. DB를 직접 읽지 않고, lib/places.ts의 listStatsPlaces가 준 값으로만 계산합니다.

import { findKind, KINDS } from "./kinds.ts";
import { distanceBetween } from "./location.ts";
import type { RatingItem } from "./ratings.ts";
import type { StatsPlace } from "./stats.ts";

// 1·2·3순위 평가 기준의 가중치
export const WEIGHTS = [3, 2, 1];

// 거리 조건. max는 현재 위치에서의 직선거리(m)이고, 상관없음은 null입니다.
export const DISTANCES = [
  { value: "1.0", label: "1.0km 이하", max: 1000 },
  { value: "2.5", label: "2.5km 이하", max: 2500 },
  { value: "any", label: "상관없음", max: null },
];

export type RecommendPlace = StatsPlace & {
  sub: string | null; // 세부 분류. 모르면 null입니다.
  category: string | null;
  address: string | null;
};

// 추천 조건. kinds를 비우면 전체, 고른 음식 종류에서 세부 분류를 하나도 고르지 않으면 그 종류 전체입니다.
export type Condition = {
  kinds: string[];
  subs: string[];
  items: RatingItem[]; // 1순위부터
  maxDistance: number | null; // DISTANCES의 max
};

export type Recommendation = {
  place: RecommendPlace;
  score: number;
  parts: { name: string; score: number; isRated: boolean }[]; // isRated가 false면 내 평균으로 채운 점수입니다.
};

// 골라야 하는 평가 기준의 수. 사용하는 평가 기준이 3개보다 적으면 있는 만큼만 고릅니다.
export const countRanks = (ratingItems: RatingItem[]) => Math.min(WEIGHTS.length, ratingItems.length);

// 고를 수 있는 음식 종류와 세부 분류. 내 식당에 있는 것만 나옵니다.
export function listKindOptions(places: RecommendPlace[]): typeof KINDS {
  return KINDS.filter(({ value }) => places.some(({ kind }) => kind === value)).map((option) => ({
    ...option,
    subs: option.subs.filter((name) => places.some(({ kind, sub }) => kind === option.value && sub === name)),
  }));
}

// 주소로 받은 조건(?kind=한식&sub=횟집&item=1&distance=1.0)을 확인합니다. 고를 수 없는 값은 뺍니다.
export function toCondition(
  params: Record<string, string | string[] | undefined>,
  ratingItems: RatingItem[],
): Condition {
  const read = (name: string) => [params[name] ?? []].flat();
  const kinds = KINDS.filter(({ value }) => read("kind").includes(value));
  const itemIds = [...new Set(read("item"))].slice(0, WEIGHTS.length);
  return {
    kinds: kinds.map(({ value }) => value),
    subs: kinds.flatMap(({ subs }) => subs).filter((sub) => read("sub").includes(sub)),
    items: itemIds.flatMap((itemId) => ratingItems.find(({ id }) => String(id) === itemId) ?? []),
    maxDistance: DISTANCES.find(({ value }) => read("distance").includes(value))?.max ?? null,
  };
}

export function filterByKind(places: RecommendPlace[], { kinds, subs }: Condition): RecommendPlace[] {
  if (kinds.length === 0) return places;
  return places.filter(({ kind, sub }) => {
    if (kind === null || !kinds.includes(kind)) return false;
    const pickedSubs = findKind(kind)?.subs.filter((name) => subs.includes(name)) ?? [];
    return pickedSubs.length === 0 || (sub !== null && pickedSubs.includes(sub));
  });
}

type Coords = { lat: number | null; lng: number | null };

// 현재 위치에서의 거리를 더하고, 거리 조건에 맞는 것만 순서대로 남깁니다.
// 거리를 모르는 식당(distance가 null)은 상관없음일 때만 남습니다. 현재 위치를 서버로 보내지 않으려고 브라우저에서 계산합니다.
export function filterByDistance<P extends Coords>(
  places: P[],
  from: { lat: number; lng: number } | null,
  maxDistance: number | null,
): (P & { distance: number | null })[] {
  return places
    .map((place) => {
      const { lat, lng } = place;
      return { ...place, distance: from && lat !== null && lng !== null ? distanceBetween(from, { lat, lng }) : null };
    })
    .filter(({ distance }) => maxDistance === null || (distance !== null && distance <= maxDistance));
}

// 음식 종류에 맞는 식당을 추천 점수가 높은 순으로 돌려줍니다.
// 추천 점수는 식당의 평가 기준별 평균 별점에 순위별 가중치를 적용한 평균입니다.
// 별점이 없는 기준은 내가 그 기준에 준 모든 별점의 평균으로 채웁니다. 고른 기준의 별점이 하나도 없는 식당은 뺍니다.
export function recommend(places: RecommendPlace[], condition: Condition): Recommendation[] {
  const criteria = condition.items.flatMap(({ id, name }, index) => {
    const mean = average(places.flatMap((place) => scoresOf(place, id))); // 음식 종류와 관계없이 내 식당 전체의 평균
    return mean === null ? [] : [{ id, name, mean, weight: WEIGHTS[index] }]; // 아무 식당에도 별점이 없는 기준은 세지 않습니다.
  });
  const totalWeight = sum(criteria.map(({ weight }) => weight));

  return filterByKind(places, condition)
    .map((place) => {
      const parts = criteria.map(({ id, name, mean }) => {
        const own = average(scoresOf(place, id));
        return { name, score: own ?? mean, isRated: own !== null };
      });
      return { place, parts, score: sum(parts.map(({ score }, index) => score * criteria[index].weight)) / totalWeight };
    })
    .filter(({ parts }) => parts.some(({ isRated }) => isRated))
    .sort((a, b) => b.score - a.score);
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const average = (values: number[]) => (values.length > 0 ? sum(values) / values.length : null);
const scoresOf = (place: RecommendPlace, itemId: number) =>
  place.visits.flatMap(({ ratings }) => ratings.filter(({ id }) => id === itemId).map(({ score }) => score));
