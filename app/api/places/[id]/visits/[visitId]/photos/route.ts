import { addPhoto, MAX_PHOTOS, parsePhoto } from "@/lib/photos";
import { createClient, getUserId } from "@/lib/supabase/server";

const error = (message: string, status: number) => Response.json({ error: message }, { status });
const notFound = () => error("기록을 찾을 수 없습니다.", 404);

// 기록에 사진 한 장 추가. JSON이 아니라 폼 데이터의 photo 칸으로 받습니다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string; visitId: string }> }) {
  const db = await createClient();
  const userId = await getUserId(db);
  if (!userId) return error("로그인이 필요합니다.", 401);
  const { id, visitId } = await params;
  const ids = [Number(id), Number(visitId)] as const;
  if (!ids.every(Number.isSafeInteger)) return notFound();

  const form = await request.formData().catch(() => null);
  const input = await parsePhoto(form?.get("photo"));
  if ("error" in input) return error(input.error, 400);
  const added = await addPhoto(db, userId, ...ids, input.bytes);
  if (added === "not_found") return notFound();
  if (added === "full") return error(`사진은 기록 하나에 ${MAX_PHOTOS}장까지 붙일 수 있습니다.`, 400);
  return Response.json(added, { status: 201 });
}
