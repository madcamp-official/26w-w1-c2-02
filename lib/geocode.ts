// 주소를 좌표로 바꿉니다. 외부 지도 서비스를 쓰지 않고, 식당 목록(restaurants)에 있는 주소와 좌표에서 찾습니다.
// 그래서 식당 목록에 없는 지역(대전 밖)의 주소는 찾지 못합니다.

import type { SupabaseClient } from "@supabase/supabase-js";
import { addressKey } from "./normalize.ts";

export type Coords = { lat: number; lng: number };
export type KnownAddress = Coords & { address_key: string | null; lot_address_key: string | null };

// 같은 주소가 목록에 없으면, 같은 길에서 건물번호가 이만큼까지 차이 나는 가장 가까운 번호의 좌표를 씁니다.
// 건물번호는 길을 따라 10m에 1씩 커집니다. 대전 식당 주소로 재 보니 이렇게 구한 좌표의 90%가 실제와 100m 안쪽이었습니다.
const MAX_GAP = 10;

// "대전유성구대학로99번길12-3" → 길 "대전유성구대학로99번길", 번호 12, 가지번호 3. 지번 주소면 null입니다.
function parseRoad(key: string) {
  const match = key.match(/^(.*[로길])(\d+)(?:-(\d+))?$/);
  return match && { road: match[1], number: Number(match[2]), branch: Number(match[3] ?? 0) };
}

// 비교용 주소. "유성구 대학로 99"처럼 구부터 적은 주소는 대전으로 봅니다.
export function toKey(address: string): string | null {
  return addressKey(/^\s*(동|중|서|유성|대덕)구\s/.test(address) ? `대전 ${address}` : address);
}

// 아는 주소 중에서 같은 주소를 찾고, 없으면 같은 길에서 번호가 가장 가까운 곳을 찾습니다.
export function pickCoords(known: KnownAddress[], key: string): Coords | null {
  const toCoords = ({ lat, lng }: Coords) => ({ lat, lng });
  const same = known.find((row) => row.address_key === key || row.lot_address_key === key);
  if (same) return toCoords(same);

  const target = parseRoad(key);
  if (!target) return null;
  const [nearest] = known
    .flatMap((row) => {
      const found = row.address_key === null ? null : parseRoad(row.address_key);
      if (found?.road !== target.road) return [];
      return [{ row, gap: Math.abs(found.number - target.number), branchGap: Math.abs(found.branch - target.branch) }];
    })
    .filter(({ gap }) => gap <= MAX_GAP)
    .sort((a, b) => a.gap - b.gap || a.branchGap - b.branchGap);
  return nearest ? toCoords(nearest.row) : null;
}

async function findCoords(db: SupabaseClient, key: string): Promise<Coords | null> {
  // key에는 글자, 숫자, -만 있어 조건에 그대로 넣어도 안전합니다.
  const filters = [`lot_address_key.eq.${key}`];
  const target = parseRoad(key);
  if (target) {
    const numbers = Array.from({ length: MAX_GAP * 2 + 1 }, (_, index) => target.number - MAX_GAP + index);
    filters.push(`address_key.match."^${target.road}(${numbers.filter((number) => number > 0).join("|")})(-[0-9]+)?$"`);
  }
  const { data } = await db
    .from("restaurants")
    .select("address_key, lot_address_key, lat, lng")
    .or(filters.join(","))
    .not("lat", "is", null)
    .not("lng", "is", null)
    .overrideTypes<KnownAddress[], { merge: false }>()
    .throwOnError();
  return pickCoords(data, key);
}

type Place = { address: string | null; lat: number | null; lng: number | null };

// 좌표가 없는 식당은 주소로 좌표를 찾아 채웁니다. 주소가 없거나 찾지 못한 식당은 그대로 둡니다.
export async function fillCoords<P extends Place>(db: SupabaseClient, places: P[]): Promise<P[]> {
  return Promise.all(
    places.map(async (place) => {
      if (place.lat !== null && place.lng !== null) return place;
      const key = place.address && toKey(place.address);
      return key ? { ...place, ...(await findCoords(db, key)) } : place;
    }),
  );
}
