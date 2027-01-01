"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm({ next }: { next: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const callbackUrl = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function loginWithKakao() {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "kakao",
      options: { redirectTo: callbackUrl() },
    });
    if (error) setMessage("카카오 로그인을 시작하지 못했습니다.");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { email: String(form.get("email")), password: String(form.get("password")) };
    const isSignUp = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "signup";

    setBusy(true);
    setMessage("");
    const { auth } = createClient();
    const { data, error } = isSignUp
      ? await auth.signUp({ ...credentials, options: { emailRedirectTo: callbackUrl() } })
      : await auth.signInWithPassword(credentials);
    setBusy(false);

    if (error) setMessage(`${isSignUp ? "가입" : "로그인"}하지 못했습니다. (${error.message})`);
    else if (!data.session) setMessage("확인 메일을 보냈습니다. 메일의 링크를 눌러 가입을 마쳐 주세요.");
    else window.location.assign(next); // 서버가 새 로그인 쿠키를 읽도록 페이지를 새로 엽니다.
  }

  return (
    <>
      <p>
        <button type="button" onClick={loginWithKakao}>
          카카오로 로그인
        </button>
      </p>
      <form onSubmit={submit}>
        <p>
          <label>
            이메일 <input name="email" type="email" autoComplete="email" required />
          </label>
        </p>
        <p>
          <label>
            비밀번호{" "}
            <input name="password" type="password" autoComplete="current-password" minLength={6} required />
          </label>
        </p>
        <button type="submit" value="login" disabled={busy}>
          로그인
        </button>{" "}
        <button type="submit" value="signup" disabled={busy}>
          회원가입
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
    </>
  );
}
