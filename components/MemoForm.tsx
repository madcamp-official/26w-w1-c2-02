"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { RatingItem } from "@/lib/ratings";
import { postJson } from "./post-json";
import RatingInputs from "./RatingInputs";
import { useDraft } from "./use-draft";

// 오늘의 기록. 평점과 메모를 함께 적고, 저장을 누르면 기록 하나로 남습니다.
export default function MemoForm({ placeId, ratingItems }: { placeId: number; ratingItems: RatingItem[] }) {
  const router = useRouter();
  const { draft, updateDraft, clearDraft } = useDraft(placeId);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  // 다른 기기에서 뺀 항목의 점수가 남아 있을 수 있어, 화면에 있는 항목의 점수만 저장합니다.
  const rated = ratingItems.filter(({ id }) => id in draft.scores);
  const scores = Object.fromEntries(rated.map(({ id }) => [id, draft.scores[id]]));
  const unsaved = draft.memo.trim() !== "" || rated.length > 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await postJson(`/api/places/${placeId}/visits`, { memo: draft.memo, scores });
      clearDraft();
      router.refresh(); // 지난 기록 목록을 다시 불러옵니다.
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit}>
      <h2>오늘의 기록</h2>
      <RatingInputs
        items={ratingItems}
        scores={draft.scores}
        onChange={(next) => updateDraft({ ...draft, scores: next })}
      />
      {ratingItems.length > 0 ? (
        <p>별의 왼쪽을 누르면 반 개(0.5점)만 채워집니다. 같은 점수를 다시 누르면 지워집니다.</p>
      ) : (
        <p>
          평점 항목이 없습니다. <Link href="/mypage">마이페이지</Link>에서 추가할 수 있습니다.
        </p>
      )}
      <p>
        <label>
          메모
          <br />
          <textarea
            rows={4}
            value={draft.memo}
            onChange={(event) => updateDraft({ ...draft, memo: event.target.value })}
          />
        </label>
      </p>
      <button type="submit" disabled={busy}>
        {busy ? "저장 중" : "저장"}
      </button>
      {unsaved && !busy && <p>아직 저장하지 않았습니다. 저장을 눌러야 지난 기록에 남습니다.</p>}
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
