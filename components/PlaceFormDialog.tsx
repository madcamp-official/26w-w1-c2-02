"use client";

import { useEffect, useId, useRef, type FormEvent } from "react";
import { KINDS } from "@/lib/kinds";
import type { Store } from "@/lib/match-store";
import styles from "./PlaceFormDialog.module.css";

export type PlaceInput = { name: string; category: string; address: string; link: string };
type Props = {
  initial: Partial<PlaceInput>;
  candidates: Store[]; // 링크와 비슷한 식당들. 이 중에 있으면 직접 적지 않고 고를 수 있습니다.
  fromLink: boolean;
  busy: boolean;
  message: string;
  onPick: (store: Store) => void;
  onSubmit: (input: PlaceInput) => void;
  onClose: () => void;
};

// 음식점 등록 창. 직접 등록할 때와, 공유한 링크를 식당 목록에서 찾지 못했을 때 함께 씁니다.
export default function PlaceFormDialog({ initial, candidates, fromLink, busy, message, onPick, onSubmit, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    onSubmit({ name: text("name"), category: text("category"), address: text("address"), link: text("link") });
  }

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId}>음식점 등록</h2>

      {candidates.length > 0 && (
        <>
          <h3>이 중에 있나요?</h3>
          <ul className={styles.candidates}>
            {candidates.map((store) => (
              <li key={store.id}>
                <button type="button" disabled={busy} onClick={() => onPick(store)}>
                  <strong>{store.name}</strong>
                  <br />
                  {[store.category, store.address].filter(Boolean).join(" · ")}
                </button>
              </li>
            ))}
          </ul>
          <h3>없으면 직접 등록</h3>
        </>
      )}
      {fromLink && candidates.length === 0 && (
        <p>
          식당 목록에서 찾지 못한 링크입니다.{" "}
          {initial.name ? "링크에서 읽은 내용을 확인하고 저장해 주세요." : "링크에 이름이 없어 직접 적어야 합니다."}
        </p>
      )}

      <form className={styles.form} onSubmit={submit}>
        <label>
          이름 (필수)
          <input name="name" defaultValue={initial.name} maxLength={100} autoComplete="off" required />
        </label>
        <label>
          업종
          <select name="category" defaultValue={initial.category ?? ""}>
            <option value="">선택 안 함</option>
            {KINDS.map(({ value, label, hint }) => (
              <option key={value} value={value}>
                {hint ? `${label} (${hint})` : label}
              </option>
            ))}
          </select>
        </label>
        <label>
          주소
          <input name="address" defaultValue={initial.address} maxLength={200} autoComplete="off" />
        </label>
        <label>
          카카오맵 링크
          <input
            name="link"
            defaultValue={initial.link}
            placeholder="https://kko.to/..."
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        {message && <p role="alert">{message}</p>}
        <div className={styles.buttons}>
          <button type="button" disabled={busy} onClick={() => ref.current!.close()}>
            취소
          </button>
          <button type="submit" disabled={busy}>
            {busy ? "저장 중" : "저장"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
