import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanItemName, latestRating, parseScores, parseVisit } from "./ratings.ts";

test("0.5~5.0점을 0.5점 단위로 받는다", () => {
  for (const score of [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]) {
    assert.deepEqual(parseScores({ "12": score }), { "12": score });
  }
  assert.deepEqual(parseScores({}), {});
});

test("범위나 단위가 맞지 않는 평점은 받지 않는다", () => {
  for (const score of [-0.5, 0, 5.5, 4.3, 0.1, "4", null, NaN, Infinity]) {
    assert.equal(parseScores({ "12": score }), null, String(score));
  }
  for (const value of [null, undefined, 3, "x", [4], { 맛: 4 }, { "1.5": 4 }, { "-1": 4 }, { "012": 4 }]) {
    assert.equal(parseScores(value), null);
  }
});

test("메모와 평점 중 하나만 있어도 기록으로 받는다", () => {
  assert.deepEqual(parseVisit({ memo: " 좋음 " }), { memo: "좋음", scores: null });
  assert.deepEqual(parseVisit({ memo: "", scores: { "1": 0.5 } }), { memo: "", scores: { "1": 0.5 } });
  assert.deepEqual(parseVisit({ memo: "좋음", scores: {} }), { memo: "좋음", scores: {} });
  for (const body of [null, "x", [], {}, { memo: "  " }, { memo: 3 }, { scores: {} }, { memo: "좋음", scores: { "1": 6 } }]) {
    assert.ok("error" in parseVisit(body), JSON.stringify(body));
  }
});

test("평점이 있는 가장 최근 기록의 평균을 구한다", () => {
  const visit = (...scores: number[]) => ({ ratings: scores.map((score) => ({ score, is_active: true })) });
  assert.equal(latestRating([visit(4.5, 3), visit(1)]), 3.75);
  assert.equal(latestRating([visit(), visit(2, 3, 4), visit(5)]), 3); // 메모만 남긴 기록은 건너뜀
  assert.equal(latestRating([visit()]), null);
  assert.equal(latestRating([]), null);
});

test("평균에서 뺀 항목의 평점은 세지 않는다", () => {
  const active = (score: number) => ({ score, is_active: true });
  const removed = (score: number) => ({ score, is_active: false });
  assert.equal(latestRating([{ ratings: [active(4), removed(1), active(3)] }]), 3.5);
  assert.equal(latestRating([{ ratings: [removed(1)] }, { ratings: [active(5), removed(2)] }]), 5); // 뺀 항목만 있는 기록은 건너뜀
  assert.equal(latestRating([{ ratings: [removed(1)] }]), null);
});

test("항목 이름의 공백과 자모 표기를 맞춘다", () => {
  assert.equal(cleanItemName("  가성비  좋음\n"), "가성비 좋음");
  assert.equal(cleanItemName("맛".normalize("NFD")), "맛");
  assert.equal(cleanItemName("   "), "");
});
