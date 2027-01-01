import assert from "node:assert/strict";
import test from "node:test";
import { getPlaceId, parseKakaoUrl, parseShareText, readShare } from "./kakao.ts";

test("장소 링크에서 ID를 꺼낸다", () => {
  for (const url of [
    "https://applink.map.kakao.com/place?id=10118504&t_src=share",
    "https://map.kakao.com/?itemId=10118504&q=x",
    "https://map.kakao.com/link/map/10118504",
    "https://map.kakao.com/place/10118504",
    "https://place.map.kakao.com/10118504",
  ]) {
    assert.equal(getPlaceId(new URL(url)), "10118504", url);
  }
});

test("장소가 아닌 링크에는 ID가 없다", () => {
  for (const url of ["https://map.kakao.com/?q=x&urlX=1&urlY=2", "https://map.kakao.com/link/map/37.5,127.0", "https://place.map.kakao.com/"]) {
    assert.equal(getPlaceId(new URL(url)), null, url);
  }
});

test("카카오맵이 아닌 주소는 거부한다", () => {
  for (const url of ["http://127.0.0.1:54321", "https://kko.to.evil.com/x", "https://evil.com/?u=kko.to", "javascript:alert(1)"]) {
    assert.equal(parseKakaoUrl(url), null, url);
  }
  assert.equal(parseKakaoUrl("http://kko.to/abc")?.href, "https://kko.to/abc");
});

test("공유 글에서 이름과 주소를 나눈다", () => {
  const expected = { name: "예시식당", address: "대전 유성구 대학로 99" };
  assert.deepEqual(parseShareText("[카카오맵] 예시식당\n대전 유성구 대학로 99\nhttps://kko.to/abc"), expected);
  assert.deepEqual(parseShareText("예시식당\n[카카오맵]\n대전 유성구 대학로 99 https://kko.to/abc"), expected);
  assert.deepEqual(parseShareText("https://kko.to/abc"), { name: null, address: null });
});

test("단축 링크가 아니면 카카오에 접속하지 않고 읽는다", async () => {
  assert.deepEqual(await readShare("예시식당 https://map.kakao.com/?itemId=123"), {
    url: "https://map.kakao.com/?itemId=123",
    kakaoPlaceId: "123",
    name: "예시식당",
    address: null,
  });
  await assert.rejects(readShare("링크 없음"), /찾지 못했습니다/);
});
