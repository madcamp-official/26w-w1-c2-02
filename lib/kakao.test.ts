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

test("휴대폰마다 다른 공유 글에서 이름과 주소를 나눈다", () => {
  const link = "https://kko.to/abc";
  const name = "예시식당 대전카이스트점";
  const address = "대전 유성구 대학로 99";
  // 아이폰: 이름 + 링크
  assert.deepEqual(parseShareText(`[카카오맵] ${name} ${link}`), { name, address: null });
  assert.deepEqual(parseShareText(`[카카오맵] ${name}\n${link}`), { name, address: null });
  // 안드로이드(삼성): 이름 + 주소 + 링크. 줄이 나뉘어 있거나 한 줄로 붙어 있습니다.
  assert.deepEqual(parseShareText(`[카카오맵] ${name}\r\n${address}\r\n${link}`), { name, address });
  assert.deepEqual(parseShareText(`[카카오맵] ${name} ${address} ${link}`), { name, address });
  assert.deepEqual(parseShareText(`[카카오맵] 대전 부르스 대전광역시 유성구 대학로 99 1층 ${link}`), {
    name: "대전 부르스",
    address: "대전광역시 유성구 대학로 99 1층",
  });
  assert.deepEqual(parseShareText(`[카카오맵] ${name} 세종특별자치시 한누리대로 1 ${link}`), {
    name,
    address: "세종특별자치시 한누리대로 1",
  });
  // 건물번호가 없는 주소
  assert.deepEqual(parseShareText(`[카카오맵] ${name}\n대전 유성구 대학로\n${link}`), { name, address: "대전 유성구 대학로" });
  // 지역 이름이 들어간 가게 이름
  assert.deepEqual(parseShareText(`[카카오맵] 대전 중구 칼국수 ${link}`), { name: "대전 중구 칼국수", address: null });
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
