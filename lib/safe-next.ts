// 로그인 뒤 돌아갈 주소. 다른 사이트로 보내지 못하도록 우리 웹 안의 경로만 허용합니다.
export function safeNext(next: string | null | undefined): string {
  if (!next?.startsWith("/")) return "/";
  const base = "http://localhost";
  const url = URL.parse(next, base);
  return url?.origin === base ? url.pathname + url.search : "/";
}
