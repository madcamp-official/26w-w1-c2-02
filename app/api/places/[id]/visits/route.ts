import { getPlace, listVisits, saveVisit } from "@/lib/places";
import { parseVisit } from "@/lib/ratings";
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

// 이 식당의 방문 기록(메모와 평점) 목록
export async function GET(_request: Request, context: Context) {
  const { failed, db, placeId } = await open(context);
  if (failed) return failed;
  return Response.json({ visits: await listVisits(db, placeId) });
}

// 오늘 날짜로 기록 추가: { memo, scores: { 항목 ID: 점수 } }
export async function POST(request: Request, context: Context) {
  const { failed, db, placeId } = await open(context);
  if (failed) return failed;
  const input = parseVisit(await request.json().catch(() => null));
  if ("error" in input) return error(input.error, 400);
  const visit = await saveVisit(db, placeId, null, input.memo, input.scores);
  return visit ? Response.json({ visit }, { status: 201 }) : error("평점 항목을 찾을 수 없습니다.", 404);
}
