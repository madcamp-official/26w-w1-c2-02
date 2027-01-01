import type { SupabaseClient } from "@supabase/supabase-js";
import type { KakaoShare } from "./kakao.ts";
import { addressKey, isSameName, nameKey } from "./normalize.ts";

export type Store = { id: number; name: string; category: string | null; address: string | null };
type StoreRow = Store & { kakao_place_id: string | null };

export type Match =
  | { store: Store; isNewLink: boolean } // isNewLink: 통합 DB에 카카오 ID를 새로 채워야 하는지
  | { candidates: Store[] }; // 확실하지 않아 사용자가 골라야 하는 가게들

const COLUMNS = "id, name, category, address, kakao_place_id";
const MAX_CANDIDATES = 10;

// 공유된 식당을 통합 DB(stores)에서 찾습니다. 확실할 때만 하나로 정합니다.
export async function matchStore(db: SupabaseClient, share: KakaoShare): Promise<Match> {
  // 1. 카카오 ID가 이미 매핑된 가게
  if (share.kakaoPlaceId) {
    const { data } = await db
      .from("stores")
      .select(COLUMNS)
      .eq("kakao_place_id", share.kakaoPlaceId)
      .maybeSingle<StoreRow>()
      .throwOnError();
    if (data) return { store: toStore(data), isNewLink: false };
  }

  // 2. 주소가 같은 가게 중에서 이름이 같은 곳
  const { name } = share;
  const address = share.address && addressKey(share.address);
  let atAddress: StoreRow[] = [];
  if (address) {
    const { data } = await db
      .from("stores")
      .select(COLUMNS)
      .eq("is_active", true)
      .or(`address_key.eq.${address},lot_address_key.eq.${address}`)
      .overrideTypes<StoreRow[], { merge: false }>()
      .throwOnError();
    atAddress = data;
  }
  if (!name) return { candidates: atAddress.slice(0, MAX_CANDIDATES).map(toStore) };

  const sameName = atAddress.filter((store) => isSameName(store.name, name));
  if (sameName.length === 1) {
    const [store] = sameName;
    return { store: toStore(store), isNewLink: share.kakaoPlaceId !== null && store.kakao_place_id === null };
  }
  if (sameName.length > 1) return { candidates: sameName.slice(0, MAX_CANDIDATES).map(toStore) };

  // 3. 이름만 같은 가게. 다른 지점일 수 있어 후보로만 보여 줍니다.
  const { data } = await db
    .from("stores")
    .select(COLUMNS)
    .eq("is_active", true)
    .eq("name_key", nameKey(name))
    .limit(MAX_CANDIDATES)
    .overrideTypes<StoreRow[], { merge: false }>()
    .throwOnError();
  return { candidates: data.map(toStore) };
}

function toStore({ id, name, category, address }: StoreRow): Store {
  return { id, name, category, address };
}
