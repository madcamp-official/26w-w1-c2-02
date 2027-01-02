import { deletePhoto } from "@/lib/photos";
import { createClient, getUserId } from "@/lib/supabase/server";

type Context = { params: Promise<{ visitId: string; photoId: string }> };

const error = (message: string, status: number) => Response.json({ error: message }, { status });

// 사진 한 장 삭제. 본인 사진인지는 DB의 권한 규칙(RLS)이 확인합니다.
export async function DELETE(_request: Request, { params }: Context) {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);
  const { visitId, photoId } = await params;
  const ids = [Number(visitId), Number(photoId)] as const;
  if (!ids.every(Number.isSafeInteger) || !(await deletePhoto(db, ...ids))) {
    return error("사진을 찾을 수 없습니다.", 404);
  }
  return new Response(null, { status: 204 });
}
