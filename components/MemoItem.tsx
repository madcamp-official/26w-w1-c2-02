"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState, type FormEvent } from "react";
import type { Rating } from "@/lib/places";
import type { RatingItem, Scores } from "@/lib/ratings";
import DeleteButton from "./DeleteButton";
import { patchJson } from "./post-json";
import RatingInputs from "./RatingInputs";

type Props = { url: string; memo: string; ratings: Rating[]; ratingItems: RatingItem[] };

// 지난 기록 하나(평점과 메모). 그 자리에서 고치거나 지울 수 있습니다.
export default function MemoItem({ url, memo, ratings, ratingItems }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [scores, setScores] = useState<Scores>({});

  function edit() {
    setScores(Object.fromEntries(ratings.map(({ id, score }) => [id, score])));
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await patchJson(url, { memo: form.get("memo"), scores });
      // 새 내용을 불러온 뒤에 입력칸을 닫아, 고치기 전 내용이 잠깐 보이지 않게 합니다.
      startTransition(() => {
        router.refresh();
        setEditing(false);
        setBusy(false);
      });
    } catch (error) {
      setMessage((error as Error).message);
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <>
        {ratings.length > 0 && <p>{ratings.map(({ name, score }) => `${name} ${score.toFixed(1)}`).join(" · ")}</p>}
        {memo && <p style={{ whiteSpace: "pre-wrap" }}>{memo}</p>}
        <button type="button" onClick={edit}>
          기록 수정
        </button>{" "}
        <DeleteButton url={url} label="기록 삭제" question="이 기록을 삭제할까요? 되돌릴 수 없습니다." />
      </>
    );
  }

  // 지금은 뺀 항목이라도 이 기록에 평점이 있으면 함께 보여 줍니다.
  const removedItems = ratings.filter(({ id }) => !ratingItems.some((item) => item.id === id));
  return (
    <form onSubmit={submit}>
      <RatingInputs items={[...ratingItems, ...removedItems]} scores={scores} onChange={setScores} />
      <p>
        <textarea name="memo" aria-label="메모 수정" rows={4} defaultValue={memo} autoFocus />
      </p>
      <button type="submit" disabled={busy}>
        {busy ? "저장 중" : "저장"}
      </button>{" "}
      <button type="button" disabled={busy} onClick={cancel}>
        취소
      </button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
