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
  // 1. 카카오 ID의 매핑이 확정된 가게.
  if (share.kakaoPlaceId) {
    const confirmed = await findLinked(db, share.kakaoPlaceId, "confirmed");
    if (confirmed.length > 0) return { store: confirmed[0] };
  }

  // 2. 주소가 같은 가게 중에서 이름이 같은 곳. address_key 등은 DB가 계산해 주는 비교용 값입니다.
  const { name } = share;
  const address = share.address && addressKey(share.address);
  let atAddress: Store[] = [];
  if (address) {
    const { data } = await selectRestaurants(db)
      .or(`address_key.eq.${address},lot_address_key.eq.${address}`)
      .overrideTypes<RestaurantRow[], { merge: false }>()
      .throwOnError();
    atAddress = data.map(toStore);
  }
  if (!name) {
    // 링크만 붙여넣으면 이름과 주소가 없습니다. 매핑 후보는 틀릴 수 있어 사용자가 고르게 합니다.
    if (atAddress.length === 0 && share.kakaoPlaceId) {
      return { candidates: await findLinked(db, share.kakaoPlaceId, "candidate") };
    }
    return { candidates: atAddress.slice(0, MAX_CANDIDATES) };
  }

  const sameName = atAddress.filter((store) => isSameName(store.name, name));
  if (sameName.length === 1) return { store: sameName[0] };
  if (sameName.length > 1) return { candidates: sameName.slice(0, MAX_CANDIDATES) };

  // 3. 이름만 같은 가게. 다른 지점일 수 있어 후보로만 보여 줍니다.
  const { data } = await selectRestaurants(db)
    .eq("name_key", nameKey(name))
    .limit(MAX_CANDIDATES)
    .overrideTypes<RestaurantRow[], { merge: false }>()
    .throwOnError();
  return { candidates: data.map(toStore) };
}

// kakao_links에서 이 카카오 ID와 연결된 가게를 찾습니다.
async function findLinked(db: SupabaseClient, kakaoPlaceId: string, status: "confirmed" | "candidate"): Promise<Store[]> {
  const { data: links } = await db
    .from("kakao_links")
    .select("restaurant_id")
    .eq("kakao_place_id", kakaoPlaceId)
    .eq("status", status)
    .limit(MAX_CANDIDATES)
    .overrideTypes<{ restaurant_id: string }[], { merge: false }>()
    .throwOnError();
  if (links.length === 0) return [];

  const { data } = await selectRestaurants(db)
    .in("restaurant_id", links.map((link) => link.restaurant_id))
    .overrideTypes<RestaurantRow[], { merge: false }>()
    .throwOnError();
  return data.map(toStore);
}

// 폐업한 가게는 뺍니다. 영업 여부를 모르는 가게(unknown이나 빈 값)는 남깁니다.
function selectRestaurants(db: SupabaseClient) {
  return db.from("restaurants").select(COLUMNS).isDistinct("status", "closed");
}

function toStore(row: RestaurantRow): Store {
  return { id: row.restaurant_id, name: fullName(row), category: row.subcategory, address: row.road_address };
}
