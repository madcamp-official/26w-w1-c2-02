import { deleteVisit, saveVisit } from "@/lib/places";
import { parseVisit } from "@/lib/ratings";
import { createClient, getUserId } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string; visitId: string }> };

const error = (message: string, status: number) => Response.json({ error: message }, { status });
const notFound = () => error("기록을 찾을 수 없습니다.", 404);

// 로그인했고 주소의 번호가 올바를 때만 통과시킵니다. 본인 기록인지는 DB의 권한 규칙(RLS)이 확인합니다.
async function open({ params }: Context) {
  const db = await createClient();
  if (!(await getUserId(db))) return { failed: error("로그인이 필요합니다.", 401) };
  const { id, visitId } = await params;
  const ids = [Number(id), Number(visitId)] as const;
  if (!ids.every(Number.isSafeInteger)) return { failed: notFound() };
  return { db, ids };
}

// 기록 수정: { memo, scores: { 항목 ID: 점수 } }. scores를 보내지 않으면 평점은 그대로 둡니다.
export async function PATCH(request: Request, context: Context) {
  const { failed, db, ids } = await open(context);
  if (failed) return failed;
  const input = parseVisit(await request.json().catch(() => null));
  if ("error" in input) return error(input.error, 400);
  const visit = await saveVisit(db, ...ids, input.memo, input.scores);
  return visit ? Response.json({ visit }) : notFound();
}

// 기록 하나 삭제. 메모와 평점이 함께 지워집니다.
export async function DELETE(_request: Request, context: Context) {
  const { failed, db, ids } = await open(context);
  if (failed) return failed;
  return (await deleteVisit(db, ...ids)) ? new Response(null, { status: 204 }) : notFound();
}
