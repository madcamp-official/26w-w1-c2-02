import { ShareError } from "@/lib/kakao";
import { parseManualPlace } from "@/lib/manual-place";
import { listPlaces, saveFromChoice, saveFromShare, saveManual, type SaveResult } from "@/lib/places";
import { createClient, getUserId } from "@/lib/supabase/server";

const MAX_SHARE_LENGTH = 2000;

const error = (message: string, status: number) => Response.json({ error: message }, { status });
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

// 내 식당 목록
export async function GET() {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);
  return Response.json({ places: await listPlaces(db) });
}

// 식당 저장
// - 붙여넣은 카카오맵 링크: { text }
// - 후보 선택: { storeId, kakaoPlaceId, sourceUrl }
// - 직접 등록: { name, category, address, link, kakaoPlaceId, sourceUrl }
export async function POST(request: Request) {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);

  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) return error("요청 형식이 올바르지 않습니다.", 400);

  const shared = text(body.text);
  if (shared.length > MAX_SHARE_LENGTH) return error("붙여넣은 내용이 너무 깁니다.", 400);
  if (shared) return respond(() => saveFromShare(db, shared));

  const source = { kakaoPlaceId: text(body.kakaoPlaceId) || null, sourceUrl: text(body.sourceUrl) || null };
  const storeId = text(body.storeId);
  if (storeId) return respond(() => saveFromChoice(db, storeId, source));

  const place = parseManualPlace(body);
  if ("error" in place) return error(place.error, 400);
  return respond(() => saveManual(db, place, source));
}

// 링크를 읽다가 난 오류는 사용자에게 그대로 보여 줍니다.
async function respond(save: () => Promise<SaveResult>) {
  try {
    return Response.json(await save());
  } catch (cause) {
    if (cause instanceof ShareError) return error(cause.message, 400);
    throw cause;
  }
}
