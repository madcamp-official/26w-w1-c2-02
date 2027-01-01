import { createClient } from "@supabase/supabase-js";

// 서버 전용. 권한 규칙을 건너뛰므로 통합 DB(stores, kakao_links)를 수정할 때만 사용합니다.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
