import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanItemName, parseScores, parseVisit } from "./ratings.ts";

test("0.0~5.0점을 0.1점 단위로 받는다", () => {
  for (let tenths = 0; tenths <= 50; tenths++) {
    const scores = { "12": Number((tenths / 10).toFixed(1)) };
    assert.deepEqual(parseScores(scores), scores);
  }
  assert.deepEqual(parseScores({}), {});
});

test("범위나 단위가 맞지 않는 평점은 받지 않는다", () => {
  for (const score of [-0.1, 5.1, 4.55, 0.01, "4", null, NaN, Infinity]) {
    assert.equal(parseScores({ "12": score }), null, String(score));
  }
  for (const value of [null, undefined, 3, "x", [4], { 맛: 4 }, { "1.5": 4 }, { "-1": 4 }, { "012": 4 }]) {
    assert.equal(parseScores(value), null);
  }
});

test("메모와 평점 중 하나만 있어도 기록으로 받는다", () => {
  assert.deepEqual(parseVisit({ memo: " 좋음 " }), { memo: "좋음", scores: null });
  assert.deepEqual(parseVisit({ memo: "", scores: { "1": 0 } }), { memo: "", scores: { "1": 0 } });
  assert.deepEqual(parseVisit({ memo: "좋음", scores: {} }), { memo: "좋음", scores: {} });
  for (const body of [null, "x", [], {}, { memo: "  " }, { memo: 3 }, { scores: {} }, { memo: "좋음", scores: { "1": 6 } }]) {
    assert.ok("error" in parseVisit(body), JSON.stringify(body));
  }
});

test("항목 이름의 공백과 자모 표기를 맞춘다", () => {
  assert.equal(cleanItemName("  가성비  좋음\n"), "가성비 좋음");
  assert.equal(cleanItemName("맛".normalize("NFD")), "맛");
  assert.equal(cleanItemName("   "), "");
});
