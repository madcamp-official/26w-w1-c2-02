import { setLocationConsent } from "@/lib/profile";
import { createClient, getUserId } from "@/lib/supabase/server";

const error = (message: string, status: number) => Response.json({ error: message }, { status });

// 위치 정보 수집 동의 바꾸기: { locationConsent: true 또는 false }
export async function PATCH(request: Request) {
  const db = await createClient();
  const userId = await getUserId(db);
  if (!userId) return error("로그인이 필요합니다.", 401);
  const body = await request.json().catch(() => null);
  if (typeof body?.locationConsent !== "boolean") return error("동의 여부를 확인해 주세요.", 400);
  await setLocationConsent(db, userId, body.locationConsent);
  return Response.json({ locationConsent: body.locationConsent });
}
