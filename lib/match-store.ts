import type { SupabaseClient } from "@supabase/supabase-js";
import type { KakaoShare } from "./kakao.ts";
import { addressKey, isSameName, nameKey } from "./normalize.ts";

export type Store = { id: string; name: string; category: string | null; address: string | null };
type RestaurantRow = {
  restaurant_id: string;
  name: string;
  branch: string | null;
  subcategory: string | null;
  road_address: string | null;
};

export type Match =
  | { store: Store }
  | { candidates: Store[] }; // 확실하지 않아 사용자가 골라야 하는 가게들

const COLUMNS = "restaurant_id, name, branch, subcategory, road_address";
const MAX_CANDIDATES = 10;

// "마장동김씨", "오류점" → "마장동김씨 오류점"
export function fullName({ name, branch }: { name: string; branch: string | null }): string {
  return branch ? `${name} ${branch}` : name;
}

// 공유된 식당을 식당 목록(restaurants)에서 찾습니다. 확실할 때만 하나로 정합니다.
export async function matchStore(db: SupabaseClient, share: KakaoShare): Promise<Match> {
  // 1. 카카오 ID의 매핑이 확정된 가게. 후보(candidate)는 틀릴 수 있어 쓰지 않습니다.
  if (share.kakaoPlaceId) {
    const { data: link } = await db
      .from("kakao_links")
      .select("restaurant_id")
      .eq("kakao_place_id", share.kakaoPlaceId)
      .eq("status", "confirmed")
      .limit(1)
      .maybeSingle<{ restaurant_id: string }>()
      .throwOnError();
    if (link) {
      const { data } = await db
        .from("restaurants")
        .select(COLUMNS)
        .eq("restaurant_id", link.restaurant_id)
        .maybeSingle<RestaurantRow>()
        .throwOnError();
      if (data) return { store: toStore(data) };
    }
  }

  // 2. 주소가 같은 가게 중에서 이름이 같은 곳. address_key 등은 DB가 계산해 주는 비교용 값입니다.
  const { name } = share;
  const address = share.address && addressKey(share.address);
  let atAddress: Store[] = [];
  if (address) {
    const { data } = await db
      .from("restaurants")
      .select(COLUMNS)
      .or(`address_key.eq.${address},lot_address_key.eq.${address}`)
      .overrideTypes<RestaurantRow[], { merge: false }>()
      .throwOnError();
    atAddress = data.map(toStore);
  }
  if (!name) return { candidates: atAddress.slice(0, MAX_CANDIDATES) };

  const sameName = atAddress.filter((store) => isSameName(store.name, name));
  if (sameName.length === 1) return { store: sameName[0] };
  if (sameName.length > 1) return { candidates: sameName.slice(0, MAX_CANDIDATES) };

  // 3. 이름만 같은 가게. 다른 지점일 수 있어 후보로만 보여 줍니다.
  const { data } = await db
    .from("restaurants")
    .select(COLUMNS)
    .eq("name_key", nameKey(name))
    .limit(MAX_CANDIDATES)
    .overrideTypes<RestaurantRow[], { merge: false }>()
    .throwOnError();
  return { candidates: data.map(toStore) };
}

function toStore(row: RestaurantRow): Store {
  return { id: row.restaurant_id, name: fullName(row), category: row.subcategory, address: row.road_address };
}
