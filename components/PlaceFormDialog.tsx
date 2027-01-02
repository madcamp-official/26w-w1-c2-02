"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { findKind, kindLabel, KINDS } from "@/lib/kinds";
import type { Store } from "@/lib/match-store";
import type { Original } from "@/lib/place-input";
import styles from "./PlaceFormDialog.module.css";

type Values = { name: string; category: string; subcategory: string; address: string; link: string };
type Props = {
  title: string;
  initial: Partial<Values>;
  original?: Original | null; // 식당 목록에 있는 가게를 고칠 때의 원래 값. 비우면 이 값으로 돌아갑니다.
  candidates?: Store[]; // 링크와 비슷한 식당들. 이 중에 있으면 직접 적지 않고 고를 수 있습니다.
  fromLink?: boolean;
  busy: boolean;
  message: string;
  onPick?: (store: Store) => void;
  onSubmit: (values: Values) => void;
  onClose: () => void;
};

// 음식점 등록·수정 창. 직접 등록할 때, 공유한 링크를 식당 목록에서 찾지 못했을 때, 저장한 식당을 고칠 때 함께 씁니다.
export default function PlaceFormDialog({
  title,
  initial,
  original,
  candidates = [],
  fromLink,
  busy,
  message,
  onPick,
  onSubmit,
  onClose,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [category, setCategory] = useState(initial.category ?? "");
  const subs = findKind(category)?.subs ?? [];

  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    onSubmit({
      name: text("name"),
      category,
      subcategory: text("subcategory"),
      address: text("address"),
      link: text("link"),
    });
  }

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId}>{title}</h2>

      {candidates.length > 0 && (
        <>
          <h3>이 중에 있나요?</h3>
          <ul className={styles.candidates}>
            {candidates.map((store) => (
              <li key={store.id}>
                <button type="button" disabled={busy} onClick={() => onPick?.(store)}>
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
          {original ? "이름" : "이름 (필수)"}
          <input
            name="name"
            defaultValue={initial.name}
            placeholder={original?.name}
            maxLength={100}
            autoComplete="off"
            required={!original}
          />
          {original && <small>비우면 원래 이름({original.name})으로 돌아갑니다.</small>}
        </label>
        <label>
          업종
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">{original ? `원래대로 (${originalKind(original)})` : "선택 안 함"}</option>
            {KINDS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {subs.length > 0 && (
          <label>
            세부 분류
            {/* 업종을 바꾸면 세부 분류를 다시 고르게 합니다. */}
            <select
              key={category}
              name="subcategory"
              defaultValue={category === initial.category ? initial.subcategory : ""}
            >
              <option value="">선택 안 함</option>
              {subs.map((sub) => (
                <option key={sub}>{sub}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          주소
          <input name="address" defaultValue={initial.address} maxLength={200} autoComplete="off" disabled={!!original} />
          {original && <small>식당 목록에서 가져온 주소는 지도 위치와 맞아야 해서 바꿀 수 없습니다.</small>}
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

const originalKind = ({ category, subcategory }: Original) =>
  [category && kindLabel(category), subcategory].filter(Boolean).join(" > ") || "정보 없음";
