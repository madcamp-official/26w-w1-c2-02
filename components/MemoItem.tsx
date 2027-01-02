"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState, type FormEvent } from "react";
import type { Rating } from "@/lib/places";
import type { Photo } from "@/lib/photos";
import type { RatingItem, Scores } from "@/lib/ratings";
import DeleteButton from "./DeleteButton";
import PhotoPicker, { usePhotoPicker } from "./PhotoPicker";
import styles from "./Photos.module.css";
import { patchJson, uploadPhotos } from "./post-json";
import RatingInputs from "./RatingInputs";

type Props = { url: string; memo: string; ratings: Rating[]; photos: Photo[]; ratingItems: RatingItem[] };

// 지난 기록 하나(평점과 메모, 사진). 그 자리에서 고치거나 지울 수 있습니다.
export default function MemoItem({ url, memo, ratings, photos, ratingItems }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [scores, setScores] = useState<Scores>({});
  const picker = usePhotoPicker(photos.length);

  function edit() {
    setScores(Object.fromEntries(ratings.map(({ id, score }) => [id, score])));
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setMessage("");
    picker.setPhotos([]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      await patchJson(url, { memo: form.get("memo"), scores });
      const failed = await uploadPhotos(url, picker.photos);
      picker.setPhotos(failed);
      if (failed.length > 0) {
        router.refresh(); // 올라간 사진은 바로 보여 주고, 남은 사진은 다시 올릴 수 있게 입력칸에 둡니다.
        throw new Error(`사진 ${failed.length}장을 올리지 못했습니다. 저장을 다시 눌러 주세요.`);
      }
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

  const photoList = photos.length > 0 && (
    <ul className={styles.photos}>
      {photos.map((photo, index) => (
        <li key={photo.id}>
          <a href={photo.url} target="_blank" rel="noreferrer">
            <img src={photo.url} alt={`사진 ${index + 1}`} loading="lazy" />
          </a>
          {editing && (
            <DeleteButton
              url={`${url}/photos/${photo.id}`}
              label="사진 삭제"
              question="이 사진을 바로 삭제할까요? 되돌릴 수 없습니다."
            />
          )}
        </li>
      ))}
    </ul>
  );

  if (!editing) {
    return (
      <>
        {ratings.length > 0 && <p>{ratings.map(({ name, score }) => `${name} ${score.toFixed(1)}`).join(" · ")}</p>}
        {memo && <p style={{ whiteSpace: "pre-wrap" }}>{memo}</p>}
        {photoList}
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
      {photoList}
      <PhotoPicker picker={picker} disabled={busy} />
      <button type="submit" disabled={busy || picker.resizing}>
        {busy ? "저장 중" : "저장"}
      </button>{" "}
      <button type="button" disabled={busy} onClick={cancel}>
        취소
      </button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
