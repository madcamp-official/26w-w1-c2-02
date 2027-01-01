import { addRatingItem, cleanItemName, listRatingItems, MAX_ITEM_NAME } from "@/lib/ratings";
import { createClient, getUserId } from "@/lib/supabase/server";

const error = (message: string, status: number) => Response.json({ error: message }, { status });

// 내 평점 항목
export async function GET() {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);
  return Response.json({ items: await listRatingItems(db) });
}

// 평점 항목 추가: { name }
export async function POST(request: Request) {
  const db = await createClient();
  if (!(await getUserId(db))) return error("로그인이 필요합니다.", 401);
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? cleanItemName(body.name) : "";
  if (!name) return error("항목 이름을 입력해 주세요.", 400);
  if (name.length > MAX_ITEM_NAME) return error(`항목 이름은 ${MAX_ITEM_NAME}자까지 쓸 수 있습니다.`, 400);
  return Response.json({ item: await addRatingItem(db, name) }, { status: 201 });
}
