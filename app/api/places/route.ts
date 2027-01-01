import { ShareError } from "@/lib/kakao";
import { listPlaces, saveFromChoice, saveFromShare } from "@/lib/places";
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
// - 공유한 글: { text }
// - 후보 선택: { storeId, kakaoPlaceId, sourceUrl }
// - 직접 입력: { name, address, kakaoPlaceId, sourceUrl }
export async function POST(request: Request) {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);

  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) return error("요청 형식이 올바르지 않습니다.", 400);

  const shared = text(body.text);
  if (shared) {
    if (shared.length > MAX_SHARE_LENGTH) return error("공유한 글이 너무 깁니다.", 400);
    try {
      return Response.json(await saveFromShare(db, shared));
    } catch (cause) {
      if (cause instanceof ShareError) return error(cause.message, 400);
      throw cause;
    }
  }

  const storeId = Number.isSafeInteger(body.storeId) ? (body.storeId as number) : null;
  const name = text(body.name);
  if (storeId === null && !name) return error("식당 이름을 입력해 주세요.", 400);
  return Response.json(
    await saveFromChoice(db, {
      storeId,
      name,
      address: text(body.address),
      kakaoPlaceId: text(body.kakaoPlaceId) || null,
      sourceUrl: text(body.sourceUrl) || null,
    }),
  );
}
