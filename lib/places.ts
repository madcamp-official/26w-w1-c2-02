import type { SupabaseClient } from "@supabase/supabase-js";
import { parseKakaoUrl, readShare, ShareError, type KakaoShare } from "./kakao.ts";
import { kindLabel } from "./kinds.ts";
import { toCustomValues, type CustomValues, type Original, type PlaceInput } from "./place-input.ts";
import { fullName, matchStore, type Store } from "./match-store.ts";
import { listPhotoPaths, removeFiles, signPhotos, type Photo, type PhotoRow } from "./photos.ts";
import { latestRating, type RatingItem, type Scores } from "./ratings.ts";
import type { RecommendPlace } from "./recommend.ts";

export type Place = {
  id: number;
  name: string;
  category: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  mapUrl: string | null;
};
// 수정 창에 채울 값까지 담은 식당
export type PlaceDetail = Place & {
  custom: { category: string | null; subcategory: string | null }; // 사용자가 고른 업종
  original: Original | null; // 식당 목록에 있는 가게의 원래 값. 직접 등록한 식당은 null입니다.
};
// 목록에 보여 주고 정렬할 때 쓰는 값까지 담은 식당
export type PlaceSummary = Place & {
  rating: number | null; // 최근 평균 평점. latestRating 참고
  lastVisit: { id: number; visited_on: string } | null;
  recordCount: number;
  kind: string | null; 
  hasMemo: boolean;
};
export type Rating = RatingItem & { is_active: boolean; score: number };
export type Visit = { id: number; visited_on: string; memo: string; ratings: Rating[]; photos: Photo[] };
export type SaveResult =
  | { status: "saved"; placeId: number; alreadySaved: boolean }
  | { status: "needs_input"; share: KakaoShare; candidates: Store[] };

type PlaceRow = {
  id: number;
  kakao_place_id: string | null;
  custom_name: string | null;
  custom_address: string | null;
  custom_category: string | null;
  custom_subcategory: string | null;
  source_url: string | null;
  restaurant: {
    name: string;
    branch: string | null;
    category: string | null;
    subcategory: string | null;
    road_address: string | null;
    lat: number | null;
    lng: number | null;
  } | null;
};

const PLACE_COLUMNS =
  "id, kakao_place_id, custom_name, custom_address, custom_category, custom_subcategory, source_url, restaurant:restaurants(name, branch, category, subcategory, road_address, lat, lng)";

// 사용자가 고친 값(custom_)이 있으면 식당 목록의 값보다 먼저 씁니다. 식당 목록은 모두가 함께 쓰므로 고치지 않습니다.
function toPlace(row: PlaceRow): Place {
  const { restaurant } = row;
  return {
    id: row.id,
    name: row.custom_name ?? (restaurant ? fullName(restaurant) : ""),
    category: row.custom_category
      ? (row.custom_subcategory ?? kindLabel(row.custom_category))
      : (restaurant?.subcategory ?? null),
    address: restaurant ? restaurant.road_address : row.custom_address,
    lat: restaurant?.lat ?? null,
    lng: restaurant?.lng ?? null,
    mapUrl: row.kakao_place_id ? `https://map.kakao.com/link/map/${row.kakao_place_id}` : row.source_url,
  };
}

// 아래 조회에는 user_id 조건이 없습니다. DB의 권한 규칙(RLS)이 본인 것만 돌려줍니다.

type PlaceSummaryRow = PlaceRow & {
  visits: { id: number; visited_on: string; memo: string; ratings: { score: number; item: { is_active: boolean } }[] }[];
};

// 최근 저장 순
export async function listPlaces(db: SupabaseClient): Promise<PlaceSummary[]> {
  const { data } = await db
    .from("places")
    .select(`${PLACE_COLUMNS}, visits(id, visited_on, memo, ratings(score, item:rating_items(is_active)))`)
    .order("created_at", { ascending: false })
    .order("visited_on", { referencedTable: "visits", ascending: false })
    .order("id", { referencedTable: "visits", ascending: false })
    .overrideTypes<PlaceSummaryRow[], { merge: false }>()
    .throwOnError();
  return data.map((row) => {
    const visits = row.visits.map((visit) => ({ ...visit, ratings: visit.ratings.map(toRating) }));
    const last = visits.at(0);
    return {
      ...toPlace(row),
      rating: latestRating(visits),
      lastVisit: last ? { id: last.id, visited_on: last.visited_on } : null,
      recordCount: visits.length,
      kind: row.custom_category ?? row.restaurant?.category ?? null,
      hasMemo: visits.some(({memo}) => memo!==""),
    };
  });
}

// 통계와 추천에 쓰는 내 식당 전체와 방문 기록
type StatsPlaceRow = PlaceRow & {
  visits: { visited_on: string; ratings: { score: number; item: { id: number; is_active: boolean } }[] }[];
};

export async function listStatsPlaces(db: SupabaseClient): Promise<RecommendPlace[]> {
  const { data } = await db
    .from("places")
    .select(
      `${PLACE_COLUMNS}, visits(id, visited_on, ratings(score, item:rating_items(id, is_active)))`,
    )
    .order("created_at", { ascending: false })
    .order("visited_on", { referencedTable: "visits", ascending: false })
    .order("id", { referencedTable: "visits", ascending: false })
    .overrideTypes<StatsPlaceRow[], { merge: false }>()
    .throwOnError();
  return data.map((row) => {
    const { id, name, category, address, lat, lng } = toPlace(row);
    return {
      id,
      name,
      category,
      address,
      kind: row.custom_category ?? row.restaurant?.category ?? null,
      sub: row.custom_category ? row.custom_subcategory : (row.restaurant?.subcategory ?? null),
      lat,
      lng,
      visits: row.visits.map(({ visited_on, ratings }) => ({ visited_on, ratings: ratings.map(toRating) })),
    };
  });
}

async function findPlaceRow(db: SupabaseClient, placeId: number): Promise<PlaceRow | null> {
  const { data } = await db
    .from("places")
    .select(PLACE_COLUMNS)
    .eq("id", placeId)
    .maybeSingle<PlaceRow>()
    .throwOnError();
  return data;
}

const toOriginal = ({ restaurant }: PlaceRow): Original | null =>
  restaurant && { name: fullName(restaurant), category: restaurant.category, subcategory: restaurant.subcategory };

export async function getPlace(db: SupabaseClient, placeId: number): Promise<PlaceDetail | null> {
  const row = await findPlaceRow(db, placeId);
  return (
    row && {
      ...toPlace(row),
      custom: { category: row.custom_category, subcategory: row.custom_subcategory },
      original: toOriginal(row),
    }
  );
}

const VISIT_COLUMNS =
  "id, visited_on, memo, ratings(score, item:rating_items(id, name, is_active)), photos:visit_photos(id, path)";

type VisitRow = Omit<Visit, "ratings" | "photos"> & {
  ratings: { score: number; item: Omit<Rating, "score"> }[];
  photos: PhotoRow[];
};

const toRating = <Item>({ score, item }: { score: number; item: Item }) => ({ ...item, score });

async function toVisits(db: SupabaseClient, rows: VisitRow[]): Promise<Visit[]> {
  const urls = await signPhotos(db, rows.flatMap((row) => row.photos.map(({ path }) => path)));
  return rows.map((row) => ({
    ...row,
    ratings: row.ratings.map(toRating).sort((a, b) => a.id - b.id),
    photos: row.photos
      .map(({ id, path }) => ({ id, url: urls.get(path) ?? "" }))
      .filter(({ url }) => url !== "") // 파일이 없는 사진은 보여 주지 않습니다.
      .sort((a, b) => a.id - b.id),
  }));
}

export async function listVisits(db: SupabaseClient, placeId: number): Promise<Visit[]> {
  const { data } = await db
    .from("visits")
    .select(VISIT_COLUMNS)
    .eq("place_id", placeId)
    .order("visited_on", { ascending: false })
    .order("id", { ascending: false })
    .overrideTypes<VisitRow[], { merge: false }>()
    .throwOnError();
  return toVisits(db, data);
}

// 방문 기록(메모와 평점)을 저장합니다. visitId가 null이면 기존 기록을 덮어쓰지 않고 오늘(한국 시간) 기록을 새로 만듭니다.
// 기록을 고칠 때 날짜는 그대로 두고, scores가 null이면 평점도 그대로 둡니다.
// 기록이나 평점 항목이 없거나 남의 것이면 아무것도 저장하지 않고 null을 돌려줍니다.
export async function saveVisit(
  db: SupabaseClient,
  placeId: number,
  visitId: number | null,
  memo: string,
  scores: Scores | null,
): Promise<Visit | null> {
  const { data: savedId, error } = await db.rpc("save_visit", {
    p_place_id: placeId,
    p_visit_id: visitId,
    p_memo: memo,
    p_scores: scores,
  });
  if (error?.code === "42501") return null; // 권한 규칙(RLS)에 막힌 경우
  if (error) throw error;
  if (savedId === null) return null;

  const { data } = await db
    .from("visits")
    .select(VISIT_COLUMNS)
    .eq("id", savedId)
    .single<VisitRow>()
    .throwOnError();
  return (await toVisits(db, [data]))[0];
}

// 지운 것이 있으면 true. 없는 기록이거나 남의 기록이면 아무것도 지우지 않고 false를 돌려줍니다.
export async function deleteVisit(db: SupabaseClient, placeId: number, visitId: number): Promise<boolean> {
  const paths = await listPhotoPaths(db, "visit_id", visitId);
  const { data } = await db
    .from("visits")
    .delete()
    .eq("id", visitId)
    .eq("place_id", placeId)
    .select("id")
    .throwOnError();
  if (data.length === 0) return false;
  await removeFiles(db, paths);
  return true;
}

// 식당을 지우면 그 식당의 메모도 DB가 함께 지웁니다(on delete cascade). 사진 파일은 DB 밖에 있어 따로 지웁니다.
export async function deletePlace(db: SupabaseClient, placeId: number): Promise<boolean> {
  const paths = await listPhotoPaths(db, "visit.place_id", placeId);
  const { data } = await db.from("places").delete().eq("id", placeId).select("id").throwOnError();
  if (data.length === 0) return false;
  await removeFiles(db, paths);
  return true;
}

type NewPlace = Partial<CustomValues> & {
  restaurant_id?: string;
  kakao_place_id?: string | null;
  source_url?: string | null;
};

// 이미 저장한 식당이면 새로 만들지 않고 기존 식당을 돌려줍니다.
async function findSaved(db: SupabaseClient, place: NewPlace): Promise<number | null> {
  for (const column of ["kakao_place_id", "restaurant_id", "source_url"] as const) {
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
  if ("store" in match) return insertPlace(db, { ...source, restaurant_id: match.store.id });
  // 식당 목록에서 하나로 정하지 못하면, 공유된 이름과 주소를 채운 등록 창을 띄워 사용자가 확인하게 합니다.
  return { status: "needs_input", share, candidates: match.candidates };
}

type Source = { kakaoPlaceId: string | null; sourceUrl: string | null };

// 앞서 읽은 링크의 정보. 화면을 거쳐 돌아온 값이라 다시 확인합니다.
const toSource = ({ kakaoPlaceId, sourceUrl }: Source) => ({
  kakao_place_id: kakaoPlaceId && /^\d{1,20}$/.test(kakaoPlaceId) ? kakaoPlaceId : null,
  source_url: sourceUrl && (parseKakaoUrl(sourceUrl)?.href ?? null),
});

// 사용자가 후보에서 고른 경우
export function saveFromChoice(db: SupabaseClient, storeId: string, source: Source): Promise<SaveResult> {
  return insertPlace(db, { ...toSource(source), restaurant_id: storeId });
}

// 사용자가 등록 창에 직접 적은 경우. 공유한 링크를 그대로 두었으면 source를 쓰고, 링크를 새로 적었으면 그 링크를 읽습니다.
export async function saveManual(db: SupabaseClient, input: PlaceInput, source: Source): Promise<SaveResult> {
  const from = input.link !== null && input.link === source.sourceUrl ? toSource(source) : await readLink(input.link);
  return insertPlace(db, { ...from, ...toCustomValues(input, null) });
}

async function readLink(link: string | null) {
  const share = link === null ? null : await readShare(link);
  return { kakao_place_id: share?.kakaoPlaceId ?? null, source_url: share?.url ?? null };
}

// 식당 정보를 고칩니다. 링크를 그대로 두었으면 카카오 장소 연결도 그대로 둡니다.
// 없는 식당이거나 남의 것이면 false, 직접 등록한 식당의 이름을 비웠으면 "name_required"를 돌려줍니다.
export async function updatePlace(
  db: SupabaseClient,
  placeId: number,
  input: PlaceInput,
): Promise<boolean | "name_required"> {
  const row = await findPlaceRow(db, placeId);
  if (!row) return false;
  const original = toOriginal(row);
  if (!original && !input.name) return "name_required";

  const link = input.link === toPlace(row).mapUrl ? {} : await readLink(input.link);
  const { data, error } = await db
    .from("places")
    .update({ ...toCustomValues(input, original), ...link })
    .eq("id", placeId)
    .select("id");
  if (error?.code === "23505") throw new ShareError("이미 저장한 다른 식당의 카카오맵 링크입니다.");
  if (error) throw error;
  return data.length > 0;
}
