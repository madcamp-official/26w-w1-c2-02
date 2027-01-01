import { addVisit, getPlace, listVisits } from "@/lib/places";
import { createClient, getUserId } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

const error = (message: string, status: number) => Response.json({ error: message }, { status });

// 로그인했고 본인 식당일 때만 통과시킵니다.
async function open({ params }: Context) {
  const db = await createClient();
  if (!(await getUserId(db))) return { failed: error("로그인이 필요합니다.", 401) };
  const placeId = Number((await params).id);
  if (!Number.isSafeInteger(placeId) || !(await getPlace(db, placeId))) {
    return { failed: error("식당을 찾을 수 없습니다.", 404) };
  }
  return { db, placeId };
}

// 이 식당의 메모 목록
export async function GET(_request: Request, context: Context) {
  const { failed, db, placeId } = await open(context);
  if (failed) return failed;
  return Response.json({ visits: await listVisits(db, placeId) });
}

// 오늘 날짜로 메모 추가: { memo }
export async function POST(request: Request, context: Context) {
  const { failed, db, placeId } = await open(context);
  if (failed) return failed;
  const body = await request.json().catch(() => null);
  const memo = typeof body?.memo === "string" ? body.memo.trim() : "";
  if (!memo) return error("메모를 입력해 주세요.", 400);
  return Response.json({ visit: await addVisit(db, placeId, memo) }, { status: 201 });
}
