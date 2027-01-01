"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { RatingItem } from "@/lib/ratings";
import { postJson } from "./post-json";
import RatingInputs, { readScores } from "./RatingInputs";

// 오늘의 평점과 메모를 한 번에 저장합니다.
export default function MemoForm({ placeId, ratingItems }: { placeId: number; ratingItems: RatingItem[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [savedCount, setSavedCount] = useState(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await postJson(`/api/places/${placeId}/visits`, { memo: form.get("memo"), scores: readScores(form) });
      setSavedCount((count) => count + 1); // key가 바뀌어 입력칸이 모두 비워집니다.
      router.refresh(); // 지난 기록 목록을 다시 불러옵니다.
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  }

  return (
    <form key={savedCount} onSubmit={submit}>
      <h2>오늘의 평점</h2>
      <RatingInputs items={ratingItems} />
      {ratingItems.length === 0 && (
        <p>
          평점 항목이 없습니다. <Link href="/mypage">마이페이지</Link>에서 추가할 수 있습니다.
        </p>
      )}

      <h2>오늘의 메모</h2>
      <p>
        <textarea name="memo" aria-label="메모" rows={4} />
      </p>
      <button type="submit" disabled={busy}>
        {busy ? "저장 중" : "저장"}
      </button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
