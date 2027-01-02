import { createClient } from "@supabase/supabase-js";

// 가져오기 스크립트 전용. 권한 규칙을 건너뛰므로 앱 코드에서는 쓰지 마세요.
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
