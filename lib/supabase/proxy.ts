import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { MENU } from "@/lib/menu";

// 만료된 로그인을 갱신하고, 로그인하지 않은 사용자를 로그인 화면으로 보냅니다.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
        },
      },
    },
  );

  // createServerClient와 getClaims 사이에 다른 코드를 넣지 마세요. 로그인이 풀릴 수 있습니다.
  const { data } = await supabase.auth.getClaims();

  const { pathname, search } = request.nextUrl;
  const isPublic = pathname === "/login" || pathname.startsWith("/auth/");
  // API는 화면 이동 대신 각 라우트가 401을 돌려줍니다.
  if (data?.claims || isPublic || pathname.startsWith("/api/")) return response;

  const loginUrl = new URL("/login", request.url);
  // 로그인하면 메모 페이지에서 시작합니다. 식당 상세나 공유 화면으로 들어온 경우에만 그 화면으로 돌아갑니다.
  if (!MENU.some(({ href }) => href === pathname)) loginUrl.searchParams.set("next", pathname + search);
  const redirect = NextResponse.redirect(loginUrl);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  for (const key of ["cache-control", "expires", "pragma"]) {
    const value = response.headers.get(key);
    if (value) redirect.headers.set(key, value);
  }
  return redirect;
}
