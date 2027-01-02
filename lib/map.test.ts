import assert from "node:assert/strict";
import { test } from "node:test";
import {
  centerName, clusterPins, clusterRadius, DISTRICTS, DONGS, findArea, FULL_VIEW, getLabels, isVisible, MAP_HEIGHT, MAP_WIDTH,
  MIN_VIEW_WIDTH, moveView, toPin, toPins, toPoint, viewHeight, zoomInto, zoomView, type Cluster, type MapPlace, type Pin, type View,
} from "./map.ts";

const place = (id: number, lat: number | null = 36.35, lng: number | null = 127.38): MapPlace => ({
  id, name: `식당${id}`, lat, lng, score: 4, visitCount: 1,
});
const pin = (id: number, x: number, y: number): Pin => ({ x, y, place: place(id) });
const ids = (clusters: Cluster[]) => clusters.map(({ pins }) => pins.map((item) => item.place.id).sort((a, b) => a - b));

test("실제 장소의 좌표가 맞는 구에 들어간다", () => {
  const find = (lat: number, lng: number) => findArea(DISTRICTS, toPoint(lat, lng))?.name;
  assert.equal(find(36.3504, 127.3845), "서구"); // 대전시청
  assert.equal(find(36.3721, 127.3604), "유성구"); // KAIST
  assert.equal(find(36.3323, 127.4342), "동구"); // 대전역
  assert.equal(find(36.3277, 127.4273), "중구"); // 은행동
});

test("좌표가 없거나 대전 밖이면 지도에 표시하지 않는다", () => {
  assert.equal(toPin(place(1, null, null)), null);
  assert.equal(toPin(place(1, 37.5665, 126.978)), null); // 서울
  assert.equal(toPin(place(1, 36.48, 127.289)), null); // 세종
});

test("위치를 아는 식당만 지도에 나온다", () => {
  assert.deepEqual(toPins([place(1), place(2, null, null), place(3)]).map((item) => item.place.id), [1, 3]);
});

test("겹치는 식당은 묶고, 확대하면 나뉜다", () => {
  const pins = [pin(1, 100, 100), pin(2, 104, 100), pin(3, 200, 200), pin(4, 108, 102)];
  const [cluster, single] = clusterPins(pins, MAP_WIDTH);
  assert.deepEqual(ids([cluster, single]), [[1, 2, 4], [3]]);
  assert.deepEqual([cluster.x, single.x], [104, 200]); // 식당들의 한가운데
  assert.equal(clusterPins(pins, 36).length, 4);
});

test("묶은 뒤에는 어떤 배율에서도 원끼리 겹치지 않는다", () => {
  const pins = Array.from({ length: 80 }, (_, index) => pin(index, 120 + ((index * 37) % 61), 150 + ((index * 53) % 47)));
  for (const width of [360, 300, 200, 90, 33, 12, 6]) {
    const clusters = clusterPins(pins, width);
    assert.equal(clusters.flatMap((cluster) => cluster.pins).length, 80);
    clusters.forEach((one, index) => {
      for (const other of clusters.slice(index + 1)) {
        const distance = Math.hypot(one.x - other.x, one.y - other.y) * (MAP_WIDTH / width);
        assert.ok(distance >= clusterRadius(one.pins.length) + clusterRadius(other.pins.length));
      }
    });
  }
});

test("묶음을 누르면 나뉠 때까지 확대하고, 같은 건물이면 null이다", () => {
  const pins = [pin(1, 100, 100), pin(2, 104, 100), pin(3, 104, 103), pin(4, 104, 103)];
  const [cluster] = clusterPins(pins, MAP_WIDTH);
  const view = zoomInto(cluster, FULL_VIEW)!;
  assert.ok(view.width <= MAP_WIDTH / 2);
  assert.ok(pins.every((item) => isVisible(item, view)));
  assert.deepEqual(ids(clusterPins(pins, view.width)), [[1], [2], [3, 4]]);
  const same = clusterPins(pins, view.width)[2];
  assert.equal(zoomInto(same, view), null);
});

test("이름을 쓸 자리는 자기 지역 안에 있다", () => {
  for (const areas of [DISTRICTS, DONGS]) {
    for (const area of areas) assert.equal(findArea(areas, area.label), area);
  }
});

test("확대해도 가리킨 곳은 화면의 같은 자리에 남고, 되돌리면 원래대로다", () => {
  const center = { x: 150, y: 200 };
  const view = zoomView(FULL_VIEW, 4, center);
  assert.equal(view.width, MAP_WIDTH / 4);
  assert.ok(Math.abs((center.x - view.x) / view.width - center.x / MAP_WIDTH) < 1e-9);
  assert.ok(Math.abs((center.y - view.y) / viewHeight(view) - center.y / MAP_HEIGHT) < 1e-9);
  assert.deepEqual(zoomView(view, 1 / 8, center), FULL_VIEW);
});

test("정해진 만큼만 확대되고, 지도 밖으로 나가지 않는다", () => {
  const corner = { x: MAP_WIDTH, y: MAP_HEIGHT };
  const views: View[] = [
    zoomView(FULL_VIEW, 1000, corner),
    zoomView(zoomView(FULL_VIEW, 4, corner), 0.5, { x: 0, y: 0 }),
    moveView(zoomView(FULL_VIEW, 4, corner), 999, 999),
    moveView(zoomView(FULL_VIEW, 4, corner), -999, -999),
  ];
  assert.equal(views[0].width, MIN_VIEW_WIDTH);
  for (const view of views) {
    assert.ok(view.x >= 0 && view.y >= 0 && view.x + view.width <= MAP_WIDTH + 1e-9);
    assert.ok(view.y + viewHeight(view) <= MAP_HEIGHT + 1e-9);
  }
  assert.deepEqual(moveView(FULL_VIEW, 10, 10), FULL_VIEW);
});

test("전체에서는 구 이름을, 확대하면 동 이름을 쓴다", () => {
  assert.deepEqual(getLabels(FULL_VIEW).map(({ name }) => name).sort(), ["대덕구", "동구", "서구", "유성구", "중구"]);
  const cityHall = toPoint(36.3504, 127.3845);
  const near = zoomView(FULL_VIEW, 12, cityHall);
  const names = getLabels(near).map(({ name }) => name);
  assert.ok(names.length > 0 && names.every((name) => name.endsWith("동")));
  const centered = { x: cityHall.x - 5, y: cityHall.y - viewHeight({ ...near, width: 10 }) / 2, width: 10 };
  assert.match(centerName(centered), /^서구 둔산\d동$/);
});
