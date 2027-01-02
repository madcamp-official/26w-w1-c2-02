"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { RatingItem } from "@/lib/ratings";
import PhotoPicker, { usePhotoPicker } from "./PhotoPicker";
import { postJson, uploadPhotos } from "./post-json";
import RatingInputs from "./RatingInputs";
import { useDraft } from "./use-draft";

// 오늘의 기록. 평점과 메모, 사진을 함께 적고, 저장을 누르면 기록 하나로 남습니다.
export default function MemoForm({ placeId, ratingItems }: { placeId: number; ratingItems: RatingItem[] }) {
  const router = useRouter();
  const { draft, updateDraft, clearDraft } = useDraft(placeId);
  const picker = usePhotoPicker(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  // 다른 기기에서 뺀 항목의 점수가 남아 있을 수 있어, 화면에 있는 항목의 점수만 저장합니다.
  const rated = ratingItems.filter(({ id }) => id in draft.scores);
  const scores = Object.fromEntries(rated.map(({ id }) => [id, draft.scores[id]]));
  const unsaved = draft.memo.trim() !== "" || rated.length > 0 || picker.photos.length > 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const url = `/api/places/${placeId}/visits`;
      const { visit } = await postJson<{ visit: { id: number } }>(url, { memo: draft.memo, scores });
      // 여기부터는 기록이 이미 남았으므로, 사진을 올리지 못해도 입력칸을 비웁니다. 다시 저장하면 기록이 두 개가 됩니다.
      const failed = await uploadPhotos(`${url}/${visit.id}`, picker.photos);
      if (failed.length > 0) {
        setMessage(`기록은 저장했지만 사진 ${failed.length}장을 올리지 못했습니다. 지난 기록의 기록 수정에서 다시 추가해 주세요.`);
      }
      clearDraft();
      picker.setPhotos([]);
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
      <PhotoPicker picker={picker} disabled={busy} />
      <button type="submit" disabled={busy || picker.resizing}>
        {busy ? "저장 중" : "저장"}
      </button>
      {unsaved && !busy && <p>아직 저장하지 않았습니다. 저장을 눌러야 지난 기록에 남습니다.</p>}
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
