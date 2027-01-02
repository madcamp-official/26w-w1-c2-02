import assert from "node:assert/strict";
import { test } from "node:test";
import type { Visit } from "./places.ts";
import { getTrends } from "./rating-trend.ts";

const TASTE = 1;
const CLEAN = 2;
const REMOVED = 9; // 마이페이지에서 뺀 항목

const visit = (visited_on: string, scores: Record<number, number>) => ({
  visited_on,
  ratings: Object.entries(scores).map(([id, score]) => ({ id: Number(id), is_active: Number(id) !== REMOVED, score })),
});

test("점수 변화는 오래된 날부터, 하루에 하나씩, 이틀 이상 매긴 것만 나온다", () => {
  const record = (id: number, visited_on: string, scores: Record<number, number>) =>
    ({ id, memo: "", ...visit(visited_on, scores) }) as Visit;
  const visits = [
    record(4, "2027-01-02", { [TASTE]: 5 }),
    record(3, "2027-01-02", { [TASTE]: 1 }),
    record(2, "2026-12-20", {}),
    record(1, "2026-12-01", { [TASTE]: 3, [CLEAN]: 4, [REMOVED]: 1 }),
  ];
  const items = [{ id: TASTE, name: "맛" }, { id: CLEAN, name: "위생" }];
  assert.deepEqual(getTrends(visits, items), [
    { id: null, name: "종합", points: [{ date: "2026-12-01", score: 3.5 }, { date: "2027-01-02", score: 5 }] },
    { id: TASTE, name: "맛", points: [{ date: "2026-12-01", score: 3 }, { date: "2027-01-02", score: 5 }] },
  ]);
  assert.deepEqual(getTrends(visits.slice(0, 2), items), []);
});
