import assert from "node:assert/strict";
import test from "node:test";
import { addressKey, isSameName, nameKey } from "./normalize.ts";

test("이름은 띄어쓰기와 기호를 무시한다", () => {
  assert.equal(nameKey("스타벅스 강남점"), nameKey("스타벅스(강남점)"));
  assert.equal(nameKey("BHC 치킨"), nameKey("bhc치킨"));
});

test("같은 도로명주소는 표기가 달라도 같은 값이 된다", () => {
  const expected = "대전유성구대학로99";
  for (const address of ["대전광역시 유성구 대학로 99 (궁동)", "대전 유성구 대학로 99", "대전 유성구 대학로 99, 1층 101호", "대전 유성구 대학로 99 2층"]) {
    assert.equal(addressKey(address), expected);
  }
  assert.equal(addressKey("경상남도 창원시 의창구 원이대로 1"), addressKey("경남 창원시 의창구 원이대로 1"));
  assert.equal(addressKey("강원특별자치도 춘천시 중앙로 1"), addressKey("강원 춘천시 중앙로 1"));
});

test("번길과 지번주소도 처리한다", () => {
  assert.equal(addressKey("대전 유성구 대학로99번길 12-3"), "대전유성구대학로99번길12-3");
  assert.equal(addressKey("대전 유성구 궁동 427-1번지"), "대전유성구궁동427-1");
  assert.notEqual(addressKey("대전 유성구 대학로 9"), addressKey("대전 유성구 대학로 99"));
});

test("번호가 없으면 주소가 아니다", () => {
  assert.equal(addressKey("대전 유성구"), null);
  assert.equal(addressKey("을지로 골뱅이"), null);
  assert.equal(addressKey(""), null);
});

test("지점명만 다른 경우는 같은 이름으로 본다", () => {
  assert.ok(isSameName("스타벅스", "스타벅스 강남점"));
  assert.ok(isSameName("성심당", "성심당"));
  assert.ok(!isSameName("김밥", "김밥천국"));
  assert.ok(!isSameName("", "성심당"));
});
