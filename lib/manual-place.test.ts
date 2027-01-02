import assert from "node:assert/strict";
import test from "node:test";
import { kindLabel } from "./kinds.ts";
import { parseManualPlace } from "./manual-place.ts";

test("이름만 있어도 등록할 수 있고, 빈칸은 null로 바꾼다", () => {
  assert.deepEqual(parseManualPlace({ name: " 예시식당 ", category: "", address: "  " }), {
    name: "예시식당",
    category: null,
    address: null,
    link: null,
  });
  assert.deepEqual(parseManualPlace({ name: "예시식당", category: "한식", address: "대전 유성구 대학로 99", link: "https://kko.to/abc" }), {
    name: "예시식당",
    category: "한식",
    address: "대전 유성구 대학로 99",
    link: "https://kko.to/abc",
  });
});

test("이름이 없거나, 모르는 업종이거나, 너무 길면 거부한다", () => {
  for (const body of [
    {},
    { name: "  " },
    { name: 123 },
    { name: "가".repeat(101) },
    { name: "예시식당", category: "없는 업종" },
    { name: "예시식당", address: "가".repeat(201) },
    { name: "예시식당", link: "h".repeat(2001) },
  ]) {
    assert.ok("error" in parseManualPlace(body), JSON.stringify(body).slice(0, 40));
  }
});

test("업종은 알아보기 쉬운 이름으로 보여 준다", () => {
  assert.equal(kindLabel("비알코올"), "카페·음료");
  assert.equal(kindLabel("모르는 값"), "모르는 값");
});
