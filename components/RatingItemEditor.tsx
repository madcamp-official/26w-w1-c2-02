"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState, type FormEvent } from "react";
import { cleanItemName, MAX_ITEM_NAME, type RatingItem } from "@/lib/ratings";
import { postJson, sendDelete } from "./post-json";
import { forgetItem } from "./use-draft";

// 마이페이지에서 평점 항목을 추가하거나 뺍니다.
export default function RatingItemEditor({ items }: { items: RatingItem[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
      startTransition(() => {
        router.refresh();
        setBusy(false);
      });
    } catch (error) {
      setMessage((error as Error).message);
      setBusy(false);
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = cleanItemName(String(new FormData(form).get("name")));
    if (items.some((item) => item.name === name)) return setMessage("이미 있는 항목입니다.");
    void run(async () => {
      await postJson("/api/rating-items", { name });
      form.reset();
    });
  }

  function remove(itemId: number) {
    void run(async () => {
      await sendDelete(`/api/rating-items/${itemId}`);
      forgetItem(itemId);
    });
  }

  return (
    <>
      {items.length === 0 && <p>평점 항목이 없습니다.</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.name}{" "}
            <button
              type="button"
              aria-label={`${item.name} 빼기`}
              disabled={busy}
              onClick={() => remove(item.id)}
            >
              빼기
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add}>
        <label>
          새 항목 <input name="name" maxLength={MAX_ITEM_NAME} placeholder="예: 가성비" autoComplete="off" required />
        </label>{" "}
        <button type="submit" disabled={busy}>
          추가
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
    </>
  );
}
