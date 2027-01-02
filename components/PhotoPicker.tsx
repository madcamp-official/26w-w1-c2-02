"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_PHOTOS } from "@/lib/photos";
import styles from "./Photos.module.css";
import { resizePhoto } from "./resize-photo";

// 골랐지만 아직 올리지 않은 사진. 고르는 즉시 줄여 두고, 기록을 저장할 때 올립니다.
// savedCount는 기록에 이미 붙어 있는 사진 수입니다.
export function usePhotoPicker(savedCount: number) {
  const [photos, setPicked] = useState<Blob[]>([]);
  const [resizing, setResizing] = useState(false);
  const [message, setMessage] = useState("");
  const room = Math.max(0, MAX_PHOTOS - savedCount - photos.length);

  async function add(files: File[]) {
    setResizing(true);
    setMessage("");
    const added: Blob[] = [];
    let unreadable = 0;
    // 큰 사진을 한꺼번에 열면 휴대폰 메모리가 모자랄 수 있어 한 장씩 줄입니다.
    for (const file of files.slice(0, room)) {
      try {
        added.push(await resizePhoto(file));
      } catch {
        unreadable += 1;
      }
    }
    setPicked((current) => [...current, ...added]);
    setResizing(false);
    setMessage(
      [
        files.length > room && `사진은 기록 하나에 ${MAX_PHOTOS}장까지라 나머지는 뺐습니다.`,
        unreadable > 0 && `이 브라우저에서 열 수 없는 사진 ${unreadable}장은 뺐습니다. JPG나 PNG로 바꿔 주세요.`,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  function setPhotos(next: Blob[]) {
    setPicked(next);
    setMessage("");
  }

  return { photos, setPhotos, room, resizing, message, add };
}

type Props = { picker: ReturnType<typeof usePhotoPicker>; disabled: boolean };

// 사진 고르기 버튼과 고른 사진 미리 보기
export default function PhotoPicker({ picker, disabled }: Props) {
  const { photos, setPhotos, room, resizing, message, add } = picker;
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.picker}>
      {photos.length > 0 && (
        <ul className={styles.photos}>
          {photos.map((photo, index) => (
            <li key={index}>
              <Preview photo={photo} label={`추가할 사진 ${index + 1}`} />
              <button
                type="button"
                disabled={disabled}
                aria-label={`추가할 사진 ${index + 1} 빼기`}
                onClick={() => setPhotos(photos.filter((other) => other !== photo))}
              >
                빼기
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = ""; // 뺐던 사진을 다시 골라도 알아차리게 합니다.
          if (files.length > 0) add(files);
        }}
      />
      <button type="button" disabled={disabled || resizing || room === 0} onClick={() => input.current?.click()}>
        {resizing ? "사진 준비 중" : "사진 추가"}
      </button>{" "}
      {room > 0 ? `${room}장 더 넣을 수 있습니다.` : `사진은 ${MAX_PHOTOS}장까지 넣을 수 있습니다.`}
      {message && <p role="alert">{message}</p>}
    </div>
  );
}

function Preview({ photo, label }: { photo: Blob; label: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(photo);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [photo]);
  return url && <img src={url} alt={label} />;
}
