import type { SupabaseClient } from "@supabase/supabase-js";
import { parseKakaoUrl, readShare, type KakaoShare } from "./kakao.ts";
import { matchStore, type Store } from "./match-store.ts";
import { createAdminClient } from "./supabase/admin.ts";

export type Place = {
  id: number;
  name: string;
  category: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  mapUrl: string | null;
};
export type Visit = { id: number; visited_on: string; memo: string };
export type SaveResult =
  | { status: "saved"; placeId: number; alreadySaved: boolean }
  | { status: "needs_input"; share: KakaoShare; candidates: Store[] };

type PlaceRow = {
  id: number;
  kakao_place_id: string | null;
  custom_name: string | null;
  custom_address: string | null;
  source_url: string | null;
  store: (Omit<Place, "id" | "mapUrl"> & { link: { kakao_place_id: string; status: string } | null }) | null;
};

const PLACE_COLUMNS =
  "id, kakao_place_id, custom_name, custom_address, source_url, store:stores(name, category, address, lat, lng, link:kakao_links(kakao_place_id, status))";

function toPlace(row: PlaceRow): Place {
  const link = row.store?.link;
  const kakaoPlaceId = row.kakao_place_id ?? (link?.status === "confirmed" ? link.kakao_place_id : null);
  return {
    id: row.id,
    name: row.store?.name ?? row.custom_name ?? "",
    category: row.store?.category ?? null,
    address: row.store?.address ?? row.custom_address,
    lat: row.store?.lat ?? null,
    lng: row.store?.lng ?? null,
    mapUrl: kakaoPlaceId ? `https://map.kakao.com/link/map/${kakaoPlaceId}` : row.source_url,
  };
}

// 아래 조회에는 user_id 조건이 없습니다. DB의 권한 규칙(RLS)이 본인 것만 돌려줍니다.

export async function listPlaces(db: SupabaseClient): Promise<Place[]> {
  const { data } = await db
    .from("places")
    .select(PLACE_COLUMNS)
    .order("created_at", { ascending: false })
    .overrideTypes<PlaceRow[], { merge: false }>()
    .throwOnError();
  return data.map(toPlace);
}

export async function getPlace(db: SupabaseClient, placeId: number): Promise<Place | null> {
  const { data } = await db
    .from("places")
    .select(PLACE_COLUMNS)
    .eq("id", placeId)
    .maybeSingle<PlaceRow>()
    .throwOnError();
  return data && toPlace(data);
}

export async function listVisits(db: SupabaseClient, placeId: number): Promise<Visit[]> {
  const { data } = await db
    .from("visits")
    .select("id, visited_on, memo")
    .eq("place_id", placeId)
    .order("visited_on", { ascending: false })
    .order("id", { ascending: false })
    .overrideTypes<Visit[], { merge: false }>()
    .throwOnError();
  return data;
}

// 기존 메모를 덮어쓰지 않고 항상 새 줄을 추가합니다. 날짜는 DB가 오늘(한국 시간)로 채웁니다.
export async function addVisit(db: SupabaseClient, placeId: number, memo: string): Promise<Visit> {
  const { data } = await db
    .from("visits")
    .insert({ place_id: placeId, memo })
    .select("id, visited_on, memo")
    .single<Visit>()
    .throwOnError();
  return data;
}

type NewPlace = {
  store_id?: number;
  kakao_place_id?: string | null;
  custom_name?: string;
  custom_address?: string | null;
  source_url?: string | null;
};

// 이미 저장한 식당이면 새로 만들지 않고 기존 식당을 돌려줍니다.
async function findSaved(db: SupabaseClient, place: NewPlace): Promise<number | null> {
  for (const column of ["kakao_place_id", "store_id", "source_url"] as const) {
    const value = place[column];
    if (value == null) continue;
    const { data } = await db
      .from("places")
      .select("id")
      .eq(column, value)
      .limit(1)
      .maybeSingle<{ id: number }>()
      .throwOnError();
    if (data) return data.id;
  }
  return null;
}

async function insertPlace(db: SupabaseClient, place: NewPlace): Promise<SaveResult> {
  const savedId = await findSaved(db, place);
  if (savedId !== null) return { status: "saved", placeId: savedId, alreadySaved: true };

  const { data, error } = await db.from("places").insert(place).select("id").single<{ id: number }>();
  if (data) return { status: "saved", placeId: data.id, alreadySaved: false };

  // 저장 버튼을 연달아 누르는 등 동시에 저장된 경우
  const racedId = error.code === "23505" ? await findSaved(db, place) : null;
  if (racedId === null) throw error;
  return { status: "saved", placeId: racedId, alreadySaved: true };
}

// 카카오맵에서 공유한 글로 식당을 저장합니다.
export async function saveFromShare(db: SupabaseClient, text: string): Promise<SaveResult> {
  const share = await readShare(text);
  const source = { kakao_place_id: share.kakaoPlaceId, source_url: share.url };

  const savedId = await findSaved(db, source);
  if (savedId !== null) return { status: "saved", placeId: savedId, alreadySaved: true };

  const match = await matchStore(db, share);
  if ("store" in match) {
    if (match.isNewLink) await linkKakaoId(match.store.id, share.kakaoPlaceId!);
    return insertPlace(db, { ...source, store_id: match.store.id });
  }
  if (match.candidates.length > 0 || !share.name) {
    return { status: "needs_input", share, candidates: match.candidates };
  }
  // 통합 DB에 없는 가게는 공유된 이름과 주소를 그대로 저장합니다.
  return insertPlace(db, { ...source, custom_name: share.name, custom_address: share.address });
}

// 카카오 매핑을 확정합니다. 이미 확정된 매핑은 바꾸지 않고, 실패해도 사용자의 저장은 계속합니다.
async function linkKakaoId(storeId: number, kakaoPlaceId: string) {
  try {
    const db = createAdminClient();
    const link = { store_id: storeId, kakao_place_id: kakaoPlaceId, status: "confirmed" };
    await db.from("kakao_links").update(link).eq("store_id", storeId).eq("status", "candidate").throwOnError();
    await db.from("kakao_links").upsert(link, { onConflict: "store_id", ignoreDuplicates: true }).throwOnError();
  } catch (error) {
    console.error("카카오 매핑을 저장하지 못했습니다.", error);
  }
}

// 사용자가 후보에서 고르거나 이름을 직접 입력한 경우.
// 사람의 선택은 틀릴 수 있어 공용 카카오 매핑은 바꾸지 않고, 본인 데이터에만 저장합니다.
export async function saveFromChoice(
  db: SupabaseClient,
  choice: {
    storeId: number | null;
    name: string;
    address: string;
    kakaoPlaceId: string | null;
    sourceUrl: string | null;
  },
): Promise<SaveResult> {
  const source = {
    kakao_place_id: choice.kakaoPlaceId && /^\d{1,20}$/.test(choice.kakaoPlaceId) ? choice.kakaoPlaceId : null,
    source_url: choice.sourceUrl && (parseKakaoUrl(choice.sourceUrl)?.href ?? null),
  };
  return insertPlace(
    db,
    choice.storeId !== null
      ? { ...source, store_id: choice.storeId }
      : { ...source, custom_name: choice.name, custom_address: choice.address || null },
  );
}
