import { ShareError } from "@/lib/kakao";
import { deletePlace, updatePlace } from "@/lib/places";
import { NAME_REQUIRED, parsePlaceInput } from "@/lib/place-input";
import { createClient, getUserId } from "@/lib/supabase/server";

const error = (message: string, status: number) => Response.json({ error: message }, { status });

// 식당 정보 수정: { name, category, subcategory, address, link }
// 식당 목록에 있는 가게는 비운 값이 원래 값으로 돌아가고, 주소는 바뀌지 않습니다.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);
  const placeId = Number((await params).id);
  if (!Number.isSafeInteger(placeId)) return error("식당을 찾을 수 없습니다.", 404);

  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) return error("요청 형식이 올바르지 않습니다.", 400);
  const input = parsePlaceInput(body);
  if ("error" in input) return error(input.error, 400);
  try {
    const updated = await updatePlace(db, placeId, input);
    if (updated === "name_required") return error(NAME_REQUIRED, 400);
    return updated ? Response.json({ id: placeId }) : error("식당을 찾을 수 없습니다.", 404);
  } catch (cause) {
    if (cause instanceof ShareError) return error(cause.message, 400);
    throw cause;
  }
}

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
