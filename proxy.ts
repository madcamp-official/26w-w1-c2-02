import { NextResponse, type NextRequest } from "next/server";
import { mockEnabled } from "@/lib/mock/enabled";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/mock" || path.startsWith("/mock/")) {
    return mockEnabled() ? NextResponse.next() : new NextResponse(null, { status: 404 });
  }
  return updateSession(request);
}

export const config = {
  // manifest와 아이콘은 로그인 전에도 열려야 앱을 설치할 수 있습니다.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.png$).*)"],
};
