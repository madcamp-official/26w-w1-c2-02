import assert from "node:assert/strict";
import { test } from "node:test";
import { filterByPeriod, getStats, listPeriods, periodLabel, toPeriod, type StatsPlace } from "./stats.ts";

const place = (id: number, kind: string | null, ...days: string[]): StatsPlace => ({
  id,
  name: `식당${id}`,
  kind,
  lat: null,
  lng: null,
  visits: days.map((visited_on) => ({ visited_on, ratings: [] })),
});

const places = [
  place(1, "한식", "2027-01-02", "2027-01-02", "2026-12-31", "2025-12-31"), // 1월 2일에 두 번 기록
  place(2, "비알코올", "2027-01-31", "2026-12-05"),
  place(3, null, "2027-01-15"),
  place(4, "한식"), // 저장만 함
];

test("같은 날 기록은 방문 한 번으로 세고, 기간 안의 것만 센다", () => {
  assert.deepEqual(["", "2026", "2027-01"].map((period) => getStats(places, period).visitCount), [6, 2, 3]);
});

test("기간 안에 방문한 식당과 그 기간의 기록만 남기고, 전체는 모두 둔다", () => {
  const filter = (period: string) => filterByPeriod(places, period).map(({ id, visits }) => [id, visits.length]);
  assert.deepEqual(filter(""), [[1, 4], [2, 2], [3, 1], [4, 0]]);
  assert.deepEqual(filter("2026"), [[1, 1], [2, 1]]);
  assert.deepEqual(filter("2027-01"), [[1, 2], [2, 1], [3, 1]]);
  assert.equal(places[0].visits.length, 4); // 원래 값은 그대로
});

test("전체는 연도별, 연도는 월별, 월은 일별로 나누고 빈 칸은 0으로 채운다", () => {
  assert.deepEqual(getStats(places, "").timeline, [
    { label: "2025년", count: 1 },
    { label: "2026년", count: 2 },
    { label: "2027년", count: 3 },
  ]);
  const year = getStats(places, "2026").timeline;
  assert.equal(year.length, 12);
  assert.deepEqual(year[11], { label: "12월", count: 2 });
  const month = getStats(places, "2027-01").timeline;
  assert.equal(month.length, 31);
  assert.deepEqual(month.filter(({ count }) => count > 0).map(({ label }) => label), ["2일", "15일", "31일"]);
  const leap = getStats([place(1, null, "2028-02-29")], "2028-02").timeline;
  assert.deepEqual(leap.at(-1), { label: "29일", count: 1 });
  assert.deepEqual(getStats([place(1, null)], "").timeline, []);
});

test("음식 종류별 횟수와 비율을 구하고, 분류 없음은 마지막에 둔다", () => {
  assert.deepEqual(getStats(places, "").kinds, [
    { label: "한식", count: 3, percent: 50 },
    { label: "카페·음료", count: 2, percent: 33 },
    { label: "분류 없음", count: 1, percent: 17 },
  ]);
  const mostlyUnknown = [place(1, null, "2027-01-02", "2027-01-01"), place(2, "중식", "2027-01-01")];
  assert.deepEqual(getStats(mostlyUnknown, "").kinds.map(({ label }) => label), ["중식", "분류 없음"]);
});

test("기록이 있는 기간만 고를 수 있고, 모르는 값은 전체로 본다", () => {
  const periods = listPeriods(places);
  assert.deepEqual(periods, { years: ["2027", "2026", "2025"], months: ["2027-01", "2026-12", "2025-12"] });
  assert.equal(toPeriod("2027", periods), "2027");
  assert.equal(toPeriod("2026-12", periods), "2026-12");
  for (const value of [undefined, "", "2024", "202", "2027-13", ["2027"]]) assert.equal(toPeriod(value, periods), "");
  assert.deepEqual(["", "2027", "2027-01"].map(periodLabel), ["전체", "2027년", "2027년 1월"]);
});
