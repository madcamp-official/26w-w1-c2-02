import assert from "node:assert/strict";
import { test } from "node:test";
import { pickCoords, toKey, type KnownAddress } from "./geocode.ts";

const known = (address: string, lot: string | null, lat: number): KnownAddress => ({
  address_key: toKey(address),
  lot_address_key: lot && toKey(lot),
  lat,
  lng: 127,
});
const list = [
  known("대전광역시 유성구 대학로 99", "대전광역시 유성구 궁동 427-1", 1),
  known("대전광역시 유성구 대학로 105", null, 2),
  known("대전광역시 유성구 대학로 105-4", null, 3),
  known("대전광역시 유성구 대학로99번길 12", null, 4),
  known("대전광역시 서구 대학로 106", null, 5),
];
const find = (address: string) => pickCoords(list, toKey(address) ?? "")?.lat ?? null;

test("같은 도로명주소나 지번주소의 좌표를 찾는다", () => {
  assert.equal(find("대전 유성구 대학로 99, 2층"), 1);
  assert.equal(find("대전 유성구 궁동 427-1"), 1);
  assert.equal(find("유성구 대학로 105-4"), 3); // 대전을 빼고 적어도 된다.
  assert.deepEqual(pickCoords(list, toKey("대전 유성구 대학로 99")!), { lat: 1, lng: 127 });
});

test("같은 주소가 없으면 같은 길에서 번호가 가장 가까운 곳을 쓴다", () => {
  assert.equal(find("대전 유성구 대학로 101"), 1);
  assert.equal(find("대전 유성구 대학로 104"), 2);
  assert.equal(find("대전 유성구 대학로 105-3"), 3);
  assert.equal(find("대전 유성구 대학로 115"), 2);
  assert.equal(find("대전 유성구 대학로99번길 14"), 4); // 대학로와 대학로99번길은 다른 길
});

test("번호가 너무 멀거나 다른 길, 다른 지역이면 찾지 않는다", () => {
  for (const address of ["대전 유성구 대학로 116", "대전 중구 대학로 99", "서울 유성구 대학로 99", "대전 유성구 궁동 427-2", "줴줴이야", ""]) {
    assert.equal(find(address), null, address);
  }
});
