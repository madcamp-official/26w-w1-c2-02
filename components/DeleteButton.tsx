"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendDelete } from "./post-json";

type Props = {
  url: string;
  label: string;
  question: string;
  nextUrl?: string; // 지운 뒤 이동할 곳. 없으면 지금 화면을 새로 고칩니다.
};

// 한 번 더 물어본 뒤 지웁니다.
// 앱 안의 브라우저에서는 확인 창(window.confirm)이 뜨지 않기도 해서 화면 안에서 물어봅니다.
export default function DeleteButton({ url, label, question, nextUrl }: Props) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function cancel() {
    setAsking(false);
    setMessage("");
  }

  async function remove() {
    setBusy(true);
    setMessage("");
    try {
      await sendDelete(url);
      if (nextUrl) router.replace(nextUrl); // 지운 화면은 기록에 남기지 않습니다.
      router.refresh();
    } catch (error) {
      setMessage((error as Error).message);
      setBusy(false);
    }
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <div role="group" aria-label={label}>
      <p>{question}</p>
      <button type="button" disabled={busy} onClick={remove}>
        {busy ? "삭제 중" : "삭제"}
      </button>{" "}
      <button type="button" disabled={busy} autoFocus onClick={cancel}>
        취소
      </button>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}
