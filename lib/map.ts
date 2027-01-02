import map from "./daejeon-map.json" with { type: "json" };

// 간략화한 대전 지도의 계산. 지도 안의 위치는 너비가 360인 그림 위의 x, y로 나타냅니다.
// daejeon-map.json은 통계청 행정구역 경계(2018, github.com/southkorea/southkorea-maps)를 단순화한 값입니다.

export type Point = { x: number; y: number };
// 지금 보여 주는 범위. 높이는 지도와 같은 비율로 정해집니다.
export type View = Point & { width: number };
// label은 이름을 쓸 자리이고, room은 그 자리에서 경계까지의 거리입니다.
export type Area = { name: string; label: Point & { room: number }; rings: number[][][] };
export type MapPlace = {
  id: number;
  name: string;
  lat: number | null;
  lng: number | null;
  score: number | null; // 평점이 없으면 null
  visitCount: number;
};
export type Pin = Point & { place: MapPlace };
export type Cluster = Point & { pins: Pin[] }; // 가까이 있어 원 하나로 보여 주는 식당들. 한 곳뿐일 수도 있습니다.

export const MAP_WIDTH = map.width;
export const MAP_HEIGHT = map.height;
export const DISTRICTS: Area[] = map.districts;
export const DONGS: Area[] = map.dongs;
export const FULL_VIEW: View = { x: 0, y: 0, width: MAP_WIDTH };
export const MIN_VIEW_WIDTH = 6; // 가장 크게 확대했을 때의 범위. 약 490m입니다.

const CLUSTER_GAP = 4; // 원과 원 사이에 두는 간격(px)
const ASPECT = MAP_HEIGHT / MAP_WIDTH;
const DONG_VIEW_WIDTH = MAP_WIDTH / 3; // 이만큼 확대하면 구 이름 대신 동 경계와 이름을 보여 줍니다.
const LABEL_ROOM = 18; // 화면 너비를 360으로 볼 때, 경계까지 이만큼은 떨어져야 동 이름을 씁니다.

// 위도와 경도를 지도 위의 위치로 바꿉니다. 대전은 좁아서 땅이 둥근 것은 무시해도 됩니다.
export function toPoint(lat: number, lng: number): Point {
  return { x: (lng - map.west) * map.perLng, y: (map.north - lat) * map.perLat };
}

// 좌표가 없거나 대전 밖이면 null입니다.
export function toPin(place: MapPlace): Pin | null {
  if (place.lat === null || place.lng === null) return null;
  const point = toPoint(place.lat, place.lng);
  return findArea(DISTRICTS, point) ? { ...point, place } : null;
}

export const toPins = (places: MapPlace[]): Pin[] => places.map(toPin).filter((pin) => pin !== null);

// 원의 반지름(px). 식당이 많이 모일수록 커집니다.
export const clusterRadius = (count: number) => (count === 1 ? 8 : Math.min(34, 13 + 3.5 * Math.sqrt(count)));

// 화면 너비를 360으로 볼 때 겹치는 원들을 하나로 합칩니다. 합친 원은 식당들의 한가운데에 둡니다.
// 확대하는 동안 원이 계속 바뀌지 않도록, 배율을 1.4배 간격으로 끊어서 계산합니다.
export function clusterPins(pins: Pin[], viewWidth: number): Cluster[] {
  const level = Math.floor(Math.log2(MAP_WIDTH / viewWidth) * 2 + 1e-9) / 2;
  const scale = 2 ** level;
  const clusters: Cluster[] = pins.map((pin) => ({ x: pin.x, y: pin.y, pins: [pin] }));
  for (;;) {
    let closest = { overlap: 0, a: -1, b: -1 };
    clusters.forEach((one, a) => {
      for (let b = a + 1; b < clusters.length; b++) {
        const other = clusters[b];
        const needed = clusterRadius(one.pins.length) + clusterRadius(other.pins.length) + CLUSTER_GAP;
        const overlap = needed - Math.hypot(one.x - other.x, one.y - other.y) * scale;
        if (overlap > closest.overlap) closest = { overlap, a, b };
      }
    });
    if (closest.a < 0) return clusters;
    const merged = [...clusters[closest.a].pins, ...clusters[closest.b].pins];
    const mean = (key: "x" | "y") => merged.reduce((sum, pin) => sum + pin[key], 0) / merged.length;
    clusters[closest.a] = { x: mean("x"), y: mean("y"), pins: merged };
    clusters.splice(closest.b, 1);
  }
}

// 묶음을 눌렀을 때 보여 줄 범위. 가장 크게 확대해도 나뉘지 않으면(같은 건물 등) null입니다.
export function zoomInto({ pins }: Cluster, view: View): View | null {
  if (clusterPins(pins, MIN_VIEW_WIDTH).length === 1) return null;
  const range = (values: number[]) => [Math.min(...values), Math.max(...values)];
  const [left, right] = range(pins.map(({ x }) => x));
  const [top, bottom] = range(pins.map(({ y }) => y));
  // 식당이 모두 들어오게 맞추되, 그래도 한 덩어리면 나뉠 때까지 더 확대합니다.
  let width = Math.min(Math.max((right - left) * 1.6, ((bottom - top) * 1.6) / ASPECT), view.width / 2);
  while (width > MIN_VIEW_WIDTH && clusterPins(pins, width).length === 1) width /= 1.4;
  width = Math.max(width, MIN_VIEW_WIDTH);
  return keepInside({ x: (left + right - width) / 2, y: (top + bottom - width * ASPECT) / 2, width });
}

function isInside(rings: number[][][], { x, y }: Point): boolean {
  return rings.some((ring) => {
    let inside = false;
    ring.forEach(([x1, y1], index) => {
      const [x2, y2] = ring[(index || ring.length) - 1];
      if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
    });
    return inside;
  });
}

export const findArea = (areas: Area[], point: Point) => areas.find(({ rings }) => isInside(rings, point));

export const toPath = ({ rings }: Area) => rings.map((ring) => `M${ring.map((point) => point.join()).join("L")}Z`).join("");

export const viewHeight = (view: View) => view.width * ASPECT;
export const showsDongs = (view: View) => view.width <= DONG_VIEW_WIDTH;

export function isVisible({ x, y }: Point, view: View): boolean {
  return x >= view.x && x <= view.x + view.width && y >= view.y && y <= view.y + viewHeight(view);
}

// 지도 밖으로 나가지 않게 맞춥니다.
function keepInside({ x, y, width }: View): View {
  const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);
  return { x: clamp(x, MAP_WIDTH - width), y: clamp(y, MAP_HEIGHT - width * ASPECT), width };
}

// factor배로 확대합니다(1보다 작으면 축소). center에 있던 곳은 화면의 같은 자리에 남습니다.
export function zoomView(view: View, factor: number, center: Point): View {
  const width = Math.min(Math.max(view.width / factor, MIN_VIEW_WIDTH), MAP_WIDTH);
  const ratio = width / view.width;
  return keepInside({ x: center.x - (center.x - view.x) * ratio, y: center.y - (center.y - view.y) * ratio, width });
}

export const moveView = (view: View, dx: number, dy: number) => keepInside({ ...view, x: view.x + dx, y: view.y + dy });

// 지금 화면에 쓸 지역 이름. 동은 이름을 쓸 만큼 크게 보이는 것만 나옵니다.
export function getLabels(view: View): { name: string; point: Point }[] {
  const areas = showsDongs(view)
    ? DONGS.filter(({ label }) => label.room * (MAP_WIDTH / view.width) >= LABEL_ROOM)
    : DISTRICTS;
  return areas.filter(({ label }) => isVisible(label, view)).map(({ name, label }) => ({ name, point: label }));
}

// 화면 한가운데의 지역. 예: "유성구 온천2동"
export function centerName(view: View): string {
  const center = { x: view.x + view.width / 2, y: view.y + viewHeight(view) / 2 };
  return [DISTRICTS, DONGS].map((areas) => findArea(areas, center)?.name ?? "").join(" ").trim();
}
