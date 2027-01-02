import assert from "node:assert/strict";
import { test } from "node:test";
import { KINDS } from "./kinds.ts";
import {
  countRanks,
  DISTANCES,
  filterByDistance,
  filterByKind,
  listKindOptions,
  recommend,
  toCondition,
  type RecommendPlace,
} from "./recommend.ts";

const TASTE = { id: 1, name: "맛" };
const CLEAN = { id: 2, name: "위생" };
const KIND = { id: 3, name: "친절" };
const PRICE = { id: 4, name: "가성비" };
const ITEMS = [TASTE, CLEAN, KIND, PRICE];

// visits는 기록마다 { 평가 기준 ID: 별점 }
const place = (name: string, kind: string | null, sub: string | null, ...visits: Record<number, number>[]): RecommendPlace => ({
  id: 0,
  name,
  kind,
  sub,
  category: sub,
  address: null,
  lat: null,
  lng: null,
  visits: visits.map((scores) => ({
    visited_on: "2027-01-02",
    ratings: Object.entries(scores).map(([id, score]) => ({ id: Number(id), is_active: true, score })),
  })),
});
const names = (places: RecommendPlace[]) => places.map(({ name }) => name);
const all = { kinds: [], subs: [], items: [TASTE, CLEAN, KIND], maxDistance: null };

test("기준별 평균을 먼저 내고 3:2:1로 가중 평균해 높은 순으로 추천한다", () => {
  const places = [
    place("친절만 좋음", "한식", null, { 1: 2, 2: 2, 3: 5 }),
    place("맛이 좋음", "한식", null, { 1: 5 }, { 1: 4, 2: 3 }, { 2: 4, 3: 2 }), // 맛 4.5, 위생 3.5, 친절 2
  ];
  const result = recommend(places, all);
  assert.deepEqual(result.map(({ place, score }) => [place.name, score]), [
    ["맛이 좋음", (3 * 4.5 + 2 * 3.5 + 2) / 6],
    ["친절만 좋음", (3 * 2 + 2 * 2 + 5) / 6],
  ]);
  // 순위를 바꾸면 결과도 바뀐다.
  const reversed = recommend(places, { ...all, items: [KIND, CLEAN, TASTE] });
  assert.deepEqual(names(reversed.map(({ place }) => place)), ["친절만 좋음", "맛이 좋음"]);
});

test("별점이 없는 기준은 음식 종류와 관계없이 내가 그 기준에 준 모든 별점의 평균으로 채운다", () => {
  const places = [
    place("친절만 평가", "한식", null, { 3: 5 }),
    place("모두 평가", "한식", null, { 1: 4.5, 2: 4, 3: 4 }),
    place("다른 종류", "중식", null, { 1: 2, 2: 3 }, { 1: 1 }), // 맛 평균 2.5, 위생 평균 3.5
  ];
  const result = recommend(places, { ...all, kinds: ["한식"] });
  assert.deepEqual(names(result.map(({ place }) => place)), ["모두 평가", "친절만 평가"]);
  assert.deepEqual(result[1].parts, [
    { name: "맛", score: 2.5, isRated: false },
    { name: "위생", score: 3.5, isRated: false },
    { name: "친절", score: 5, isRated: true },
  ]);
  assert.equal(result[1].score, (3 * 2.5 + 2 * 3.5 + 5) / 6);
});

test("고른 기준의 별점이 하나도 없는 식당은 빼고, 아무 식당에도 별점이 없는 기준은 세지 않는다", () => {
  const places = [
    place("저장만 함", "한식", null),
    place("다른 기준만 평가", "한식", null, { 4: 5 }),
    place("맛 평가", "한식", null, { 1: 4, 3: 1 }),
  ];
  const [result, ...others] = recommend(places, all);
  assert.deepEqual(others, []);
  assert.deepEqual(result.parts.map(({ name }) => name), ["맛", "친절"]);
  assert.equal(result.score, (3 * 4 + 1) / 4); // 위생을 빼도 친절의 가중치는 1 그대로
  assert.deepEqual(recommend(places.slice(0, 1), all), []);
});

test("음식 종류와 세부 분류를 여러 개 골라 거른다", () => {
  const places = [
    place("백반집", "한식", "백반/한정식"),
    place("횟집", "한식", "횟집"),
    place("분류 모르는 한식", "한식", null),
    place("중국집", "중식", "중국집"),
    place("마라탕", "중식", "마라탕/훠궈"),
    place("카페", "비알코올", "카페"),
    place("종류 모름", null, null),
  ];
  const filter = (kinds: string[], subs: string[]) => names(filterByKind(places, { kinds, subs, items: [], maxDistance: null }));
  assert.equal(filter([], []).length, places.length);
  assert.deepEqual(filter(["한식"], []), ["백반집", "횟집", "분류 모르는 한식"]);
  assert.deepEqual(filter(["한식"], ["백반/한정식", "횟집"]), ["백반집", "횟집"]);
  assert.deepEqual(filter(["한식", "중식"], ["횟집"]), ["횟집", "중국집", "마라탕"]); // 중식은 전체
  assert.deepEqual(filter(["한식", "중식"], ["횟집", "마라탕/훠궈"]), ["횟집", "마라탕"]);

  assert.deepEqual(listKindOptions(places).map(({ value, subs }) => [value, subs]), [
    ["한식", ["백반/한정식", "횟집"]],
    ["중식", ["중국집", "마라탕/훠궈"]],
    ["비알코올", ["카페"]],
  ]);
  // 세부 분류만 보고 어느 종류의 것인지 알 수 있어야 한다.
  const subs = KINDS.flatMap((kind) => kind.subs);
  assert.equal(new Set(subs).size, subs.length);
});

test("주소로 받은 조건에서 고를 수 없는 값은 뺀다", () => {
  assert.deepEqual(toCondition({}, ITEMS), { kinds: [], subs: [], items: [], maxDistance: null });
  assert.deepEqual(toCondition({ kind: ["중식", "한식", "x"], sub: ["횟집", "카페"], item: ["3", "1", "4"] }, ITEMS), {
    kinds: ["한식", "중식"],
    subs: ["횟집"], // 카페는 비알코올을 고르지 않아서 뺀다.
    items: [KIND, TASTE, PRICE], // 고른 순서 그대로
    maxDistance: null,
  });
  assert.deepEqual(toCondition({ kind: "한식", item: ["2", "2", "9", ""] }, ITEMS).items, [CLEAN]);
  assert.deepEqual([[], [TASTE], ITEMS].map(countRanks), [0, 1, 3]);
  const distances = ["1.0", "2.5", "any", "1", "-1"].map((distance) => toCondition({ distance }, ITEMS).maxDistance);
  assert.deepEqual(distances, [1000, 2500, null, null, null]);
});

test("거리 조건에 맞는 식당만 순서대로 남기고, 거리를 모르는 식당은 상관없음일 때만 남긴다", () => {
  const here = { lat: 36.35, lng: 127.38 };
  const north = (name: string, meters: number) => ({ name, lat: here.lat + meters / 111_195, lng: here.lng });
  const places = [
    north("3km", 3000),
    { name: "좌표 없음", lat: null, lng: null },
    north("2.4km", 2400),
    north("900m", 900),
    north("1.1km", 1100),
  ];
  const filter = (from: typeof here | null) =>
    DISTANCES.map(({ max }) => filterByDistance(places, from, max).map(({ name }) => name));
  const everything = places.map(({ name }) => name);
  assert.deepEqual(filter(here), [["900m"], ["2.4km", "900m", "1.1km"], everything]);
  assert.deepEqual(filter(null), [[], [], everything]); // 현재 위치를 모를 때
  const [far, unknown] = filterByDistance(places, here, null);
  assert.equal(Math.round(far.distance!), 3000);
  assert.equal(unknown.distance, null);
});
