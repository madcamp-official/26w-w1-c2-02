import { createBrowserClient } from "@supabase/ssr";

// 브라우저(화면)용. 로그인·로그아웃에만 사용합니다.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
