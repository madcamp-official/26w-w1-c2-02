import LoginForm from "@/components/LoginForm";
import { safeNext } from "@/lib/safe-next";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { next, error } = await searchParams;
  return (
    <main>
      <h1>로그인</h1>
      {error && <p role="alert">로그인하지 못했습니다. 다시 시도해 주세요.</p>}
      <LoginForm next={safeNext(typeof next === "string" ? next : null)} />
    </main>
  );
}
