"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { postJson } from "./post-json";

export default function MemoForm({ placeId }: { placeId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    try {
      await postJson(`/api/places/${placeId}/visits`, { memo: new FormData(form).get("memo") });
      form.reset();
      router.refresh(); // 지난 기록 목록을 다시 불러옵니다.
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit}>
      <p>
        <textarea name="memo" aria-label="메모" rows={4} required />
      </p>
      <button type="submit" disabled={busy}>
        메모 저장
      </button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
