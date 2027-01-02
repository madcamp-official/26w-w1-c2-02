import { deletePlace } from "@/lib/places";
import { createClient, getUserId } from "@/lib/supabase/server";

const error = (message: string, status: number) => Response.json({ error: message }, { status });

// 식당 삭제. 이 식당에 남긴 메모도 함께 지워집니다.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);
  const placeId = Number((await params).id);
  if (!Number.isSafeInteger(placeId) || !(await deletePlace(db, placeId))) {
    return error("식당을 찾을 수 없습니다.", 404);
  }
  return new Response(null, { status: 204 });
}
