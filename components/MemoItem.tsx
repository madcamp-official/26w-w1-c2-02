"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState, type FormEvent } from "react";
import DeleteButton from "./DeleteButton";
import { patchJson } from "./post-json";

// 지난 메모 하나. 그 자리에서 고치거나 지울 수 있습니다.
export default function MemoItem({ url, memo }: { url: string; memo: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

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
      await patchJson(url, { memo: form.get("memo") });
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
        <p style={{ whiteSpace: "pre-wrap" }}>{memo}</p>
        <button type="button" onClick={() => setEditing(true)}>
          메모 수정
        </button>{" "}
        <DeleteButton url={url} label="메모 삭제" question="이 메모를 삭제할까요? 되돌릴 수 없습니다." />
      </>
    );
  }
  return (
    <form onSubmit={submit}>
      <p>
        <textarea name="memo" aria-label="메모 수정" rows={4} defaultValue={memo} required autoFocus />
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
