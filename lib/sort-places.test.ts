import assert from "node:assert/strict";
import { test } from "node:test";
import type { PlaceSummary } from "./places.ts";
import { sortPlaces, SORTS, toSort } from "./sort-places.ts";

const place = (name: string, rating: number | null, visit: [string, number] | null, recordCount: number) =>
  ({ name, rating, lastVisit: visit && { visited_on: visit[0], id: visit[1] }, recordCount }) as PlaceSummary;

// 최근 저장 순
const places = [
  place("새로 저장", null, null, 0),
  place("메모만", null, ["2027-01-02", 9], 5),
  place("높은 평점", 4.5, ["2026-12-20", 3], 1),
  place("같은 날 나중", 3.25, ["2027-01-02", 10], 2),
  place("낮은 평점", 0.5, ["2027-01-01", 8], 2),
];
const names = (sort: Parameters<typeof sortPlaces>[1]) => sortPlaces(places, sort).map(({ name }) => name);

test("기준별로 정렬하고, 값이 없는 식당은 뒤로 보낸다", () => {
  assert.deepEqual(names("saved"), ["새로 저장", "메모만", "높은 평점", "같은 날 나중", "낮은 평점"]);
  assert.deepEqual(names("rating"), ["높은 평점", "같은 날 나중", "낮은 평점", "새로 저장", "메모만"]);
  assert.deepEqual(names("visited"), ["같은 날 나중", "메모만", "낮은 평점", "높은 평점", "새로 저장"]);
  assert.deepEqual(names("records"), ["메모만", "같은 날 나중", "낮은 평점", "높은 평점", "새로 저장"]);
  assert.equal(places[0].name, "새로 저장"); // 원래 배열은 그대로
});

test("모르는 정렬 값은 최근 저장 순으로 본다", () => {
  for (const { value } of SORTS) assert.equal(toSort(value), value);
  for (const value of [undefined, "", "x", "toString"]) assert.equal(toSort(value), "saved");
});
