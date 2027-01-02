import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { describeLocation, distanceBetween, failMessage, formatDistance, getLocation } from "./location.ts";

type Callbacks = [(position: unknown) => void, (error: unknown) => void];

// 브라우저의 위치 기능을 흉내 냅니다.
function fakeBrowser(isSecureContext: boolean, getCurrentPosition?: (...callbacks: Callbacks) => void) {
  const geolocation = getCurrentPosition && { getCurrentPosition };
  Object.defineProperty(globalThis, "window", { value: { isSecureContext }, configurable: true });
  Object.defineProperty(globalThis, "navigator", { value: { geolocation }, configurable: true });
}
const original = Object.getOwnPropertyDescriptor(globalThis, "navigator")!;
afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
  Object.defineProperty(globalThis, "navigator", original);
});

test("받은 위치에서 위도, 경도, 오차만 남긴다", async () => {
  const coords = { latitude: 36.35, longitude: 127.38, accuracy: 25, speed: 1 };
  fakeBrowser(true, (resolve) => resolve({ coords }));
  assert.deepEqual(await getLocation(), { lat: 36.35, lng: 127.38, accuracy: 25 });
});

test("위치를 받지 못하면 이유에 맞는 문장을 던진다", async () => {
  for (const code of [1, 2, 3]) {
    fakeBrowser(true, (_, reject) => reject({ code }));
    await assert.rejects(getLocation(), { message: failMessage(code) });
  }
  assert.equal(new Set([1, 2, 3].map(failMessage)).size, 3);
  fakeBrowser(false, () => assert.fail("https가 아니면 위치를 묻지 않는다"));
  await assert.rejects(getLocation(), /https/);
  fakeBrowser(true);
  await assert.rejects(getLocation(), /이 브라우저/);
});

test("오차가 1km를 넘으면 대략적인 위치라고 알린다", () => {
  const describe = (accuracy: number) => describeLocation({ lat: 0, lng: 0, accuracy });
  assert.match(describe(24.2), /확인했습니다\. \(오차 약 25m\)$/);
  assert.match(describe(1000), /위치를 확인했습니다\. \(오차 약 1\.0km\)$/);
  assert.match(describe(5230), /대략만 확인했습니다\. \(오차 약 5\.2km\)/);
});

test("두 좌표 사이의 직선거리를 m로 구한다", () => {
  const station = { lat: 36.3323, lng: 127.4342 }; // 대전역
  const cityHall = { lat: 36.3504, lng: 127.3845 }; // 대전시청
  assert.equal(distanceBetween(station, station), 0);
  assert.ok(Math.abs(distanceBetween(station, cityHall) - 4884) < 10);
  assert.ok(Math.abs(distanceBetween({ lat: 36, lng: 127 }, { lat: 37, lng: 127 }) - 111_195) < 1); // 위도 1도
});

test("거리는 1km부터 0.1km 단위로 올려서 쓴다", () => {
  assert.deepEqual([0, 849.6, 1000, 1001, 2500, 2510].map(formatDistance), ["0m", "850m", "1.0km", "1.1km", "2.5km", "2.6km"]);
});
