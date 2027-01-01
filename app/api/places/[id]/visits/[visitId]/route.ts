import { deleteVisit, updateVisit } from "@/lib/places";
import { createClient, getUserId } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string; visitId: string }> };

const error = (message: string, status: number) => Response.json({ error: message }, { status });
const notFound = () => error("메모를 찾을 수 없습니다.", 404);

// 로그인했고 주소의 번호가 올바를 때만 통과시킵니다. 본인 메모인지는 DB의 권한 규칙(RLS)이 확인합니다.
async function open({ params }: Context) {
  const db = await createClient();
  if (!(await getUserId(db))) return { failed: error("로그인이 필요합니다.", 401) };
  const { id, visitId } = await params;
  const ids = [Number(id), Number(visitId)] as const;
  if (!ids.every(Number.isSafeInteger)) return { failed: notFound() };
  return { db, ids };
}

// 메모 내용 수정: { memo }
export async function PATCH(request: Request, context: Context) {
  const { failed, db, ids } = await open(context);
  if (failed) return failed;
  const body = await request.json().catch(() => null);
  const memo = typeof body?.memo === "string" ? body.memo.trim() : "";
  if (!memo) return error("메모를 입력해 주세요.", 400);
  const visit = await updateVisit(db, ...ids, memo);
  return visit ? Response.json({ visit }) : notFound();
}

// 메모 하나 삭제
export async function DELETE(_request: Request, context: Context) {
  const { failed, db, ids } = await open(context);
  if (failed) return failed;
  return (await deleteVisit(db, ...ids)) ? new Response(null, { status: 204 }) : notFound();
}
