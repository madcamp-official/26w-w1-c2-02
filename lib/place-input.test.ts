import assert from "node:assert/strict";
import test from "node:test";
import { KINDS, kindLabel } from "./kinds.ts";
import { parsePlaceInput, toCustomValues, type PlaceInput } from "./place-input.ts";

const empty: PlaceInput = { name: null, category: null, subcategory: null, address: null, link: null };

test("빈칸은 null로 바꾸고 나머지는 그대로 받는다", () => {
  assert.deepEqual(parsePlaceInput({ name: " 예시식당 ", category: "", address: "  ", link: 123 }), { ...empty, name: "예시식당" });
  const full = {
    name: "예시식당",
    category: "한식",
    subcategory: "국수/칼국수",
    address: "대전 유성구 대학로 99",
    link: "https://kko.to/abc",
  };
  assert.deepEqual(parsePlaceInput(full), full);
});

test("모르는 업종이거나, 업종과 맞지 않는 세부 분류거나, 너무 길면 거부한다", () => {
  for (const body of [
    { name: "가".repeat(101) },
    { category: "없는 업종" },
    { category: "한식", subcategory: "치킨" },
    { subcategory: "치킨" },
    { address: "가".repeat(201) },
    { link: "h".repeat(2001) },
  ]) {
    assert.ok("error" in parsePlaceInput(body), JSON.stringify(body).slice(0, 40));
  }
});

test("직접 등록한 식당은 적은 그대로 저장한다", () => {
  const input = { ...empty, name: "우리동네", category: "한식", address: "대전 중구" };
  assert.deepEqual(toCustomValues(input, null), {
    custom_name: "우리동네",
    custom_category: "한식",
    custom_subcategory: null,
    custom_address: "대전 중구",
  });
});

test("식당 목록에 있는 가게는 원래 값과 다른 것만 저장하고, 주소는 저장하지 않는다", () => {
  const original = { name: "파스쿠찌대전 카이스트점", category: "비알코올", subcategory: "카페" };
  const none = { custom_name: null, custom_category: null, custom_subcategory: null, custom_address: null };
  const same = { ...empty, ...original, address: "다른 주소" };
  assert.deepEqual(toCustomValues(same, original), none);
  assert.deepEqual(toCustomValues(empty, original), none); // 비우면 원래 값으로
  assert.deepEqual(toCustomValues({ ...same, name: "파스쿠찌" }, original), { ...none, custom_name: "파스쿠찌" });
  // 세부 분류만 바꿔도 업종을 함께 저장합니다.
  assert.deepEqual(toCustomValues({ ...same, subcategory: null }, original), { ...none, custom_category: "비알코올" });
});

test("세부 분류는 한 업종에만 있고, 업종은 알아보기 쉬운 이름으로 보여 준다", () => {
  const subs = KINDS.flatMap((kind) => kind.subs);
  assert.equal(new Set(subs).size, subs.length);
  assert.equal(kindLabel("비알코올"), "카페·음료");
  assert.equal(kindLabel("모르는 값"), "모르는 값");
});
