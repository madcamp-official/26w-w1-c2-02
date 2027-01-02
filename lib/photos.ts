import type { SupabaseClient } from "@supabase/supabase-js";

export const MAX_PHOTOS = 5; // 기록 하나에 붙일 수 있는 사진 수
const MAX_SIDE = 1600; // 올리기 전에 줄이는 크기(긴 변, 픽셀)
const MAX_BYTES = 4 * 1024 * 1024;
const BUCKET = "visit-photos";
const URL_SECONDS = 60 * 60;

export type Photo = { id: number; url: string };
export type PhotoRow = { id: number; path: string };

// 비율을 지키면서 긴 변을 MAX_SIDE에 맞춥니다. 작은 사진은 키우지 않습니다.
export function fitSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// 요청으로 받은 사진을 확인합니다. 파일 이름이나 종류는 꾸밀 수 있어, JPEG인지 내용의 첫 부분을 보고 판단합니다.
export async function parsePhoto(value: unknown): Promise<{ bytes: ArrayBuffer } | { error: string }> {
  if (!(value instanceof Blob)) return { error: "사진을 골라 주세요." };
  if (value.size > MAX_BYTES) return { error: "사진이 너무 큽니다. 4MB 이하만 올릴 수 있습니다." };
  const bytes = await value.arrayBuffer();
  const [first, second, third] = new Uint8Array(bytes);
  if (first !== 0xff || second !== 0xd8 || third !== 0xff) return { error: "JPEG 사진만 올릴 수 있습니다." };
  return { bytes };
}

// 공개하지 않는 사진이라, 잠시 동안만 열리는 주소를 만듭니다. 파일 위치로 주소를 찾습니다.
export async function signPhotos(db: SupabaseClient, paths: string[]): Promise<Map<string | null, string | null>> {
  if (paths.length === 0) return new Map();
  const { data, error } = await db.storage.from(BUCKET).createSignedUrls(paths, URL_SECONDS);
  if (error) throw error;
  return new Map(data.map(({ path, signedUrl }) => [path, signedUrl]));
}

// 기록에 사진 한 장을 붙입니다. 없는 기록이거나 남의 것이면 "not_found", 이미 가득 찼으면 "full"을 돌려줍니다.
export async function addPhoto(
  db: SupabaseClient,
  userId: string,
  placeId: number,
  visitId: number,
  bytes: ArrayBuffer,
): Promise<{ id: number } | "not_found" | "full"> {
  const { data: visit } = await db
    .from("visits")
    .select("photos:visit_photos(id)")
    .eq("id", visitId)
    .eq("place_id", placeId)
    .maybeSingle<{ photos: { id: number }[] }>()
    .throwOnError();
  if (!visit) return "not_found";
  if (visit.photos.length >= MAX_PHOTOS) return "full";

  const path = `${userId}/${visitId}/${crypto.randomUUID()}.jpg`;
  const { error: uploadError } = await db.storage.from(BUCKET).upload(path, bytes, { contentType: "image/jpeg" });
  if (uploadError) throw uploadError;

  const { data, error } = await db
    .from("visit_photos")
    .insert({ visit_id: visitId, path })
    .select("id")
    .single<{ id: number }>();
  if (error) {
    await removeFiles(db, [path]);
    throw error;
  }
  return data;
}

// 지운 것이 있으면 true. 없는 사진이거나 남의 사진이면 아무것도 지우지 않고 false를 돌려줍니다.
export async function deletePhoto(db: SupabaseClient, visitId: number, photoId: number): Promise<boolean> {
  const { data } = await db
    .from("visit_photos")
    .delete()
    .eq("id", photoId)
    .eq("visit_id", visitId)
    .select("path")
    .overrideTypes<{ path: string }[], { merge: false }>()
    .throwOnError();
  await removeFiles(db, data.map(({ path }) => path));
  return data.length > 0;
}

// 기록이나 식당을 지우기 전에, 함께 지울 파일의 위치를 알아 둡니다.
export async function listPhotoPaths(db: SupabaseClient, by: "visit_id" | "visit.place_id", id: number): Promise<string[]> {
  const { data } = await db
    .from("visit_photos")
    .select("path, visit:visits!inner(place_id)")
    .eq(by, id)
    .overrideTypes<{ path: string }[], { merge: false }>()
    .throwOnError();
  return data.map(({ path }) => path);
}

// DB에서 먼저 지운 뒤에 부릅니다. 파일을 지우지 못해도 화면에는 더 나오지 않으므로, 오류로 멈추지 않고 로그만 남깁니다.
export async function removeFiles(db: SupabaseClient, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await db.storage.from(BUCKET).remove(paths);
  if (error) console.error("사진 파일을 지우지 못했습니다.", paths, error);
}
