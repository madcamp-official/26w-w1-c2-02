import { removeRatingItem } from "@/lib/ratings";
import { createClient, getUserId } from "@/lib/supabase/server";

const error = (message: string, status: number) => Response.json({ error: message }, { status });

// 평점 항목 빼기. 이미 매긴 평점은 지난 기록에 남습니다.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);
  const itemId = Number((await params).id);
  if (!Number.isSafeInteger(itemId) || !(await removeRatingItem(db, itemId))) {
    return error("평점 항목을 찾을 수 없습니다.", 404);
  }
  return new Response(null, { status: 204 });
}
