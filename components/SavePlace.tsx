"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { SaveResult } from "@/lib/places";
import { postJson } from "./post-json";

type NeedsInput = Extract<SaveResult, { status: "needs_input" }>;

// sharedText가 있으면(카카오맵 공유) 바로 저장하고, 없으면 링크를 붙여넣게 합니다.
export default function SavePlace({ sharedText }: { sharedText?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [question, setQuestion] = useState<NeedsInput | null>(null);
  const started = useRef(false);

  async function save(body: object) {
    setBusy(true);
    setMessage("");
    try {
      const result = await postJson<SaveResult>("/api/places", body);
      if (result.status === "needs_input") {
        setQuestion(result);
        setBusy(false);
        return;
      }
      const url = `/places/${result.placeId}`;
      router.refresh(); // 뒤로 가도 목록에 새 식당이 보이게 합니다.
      // 공유 화면은 기록에서 지워, 뒤로 가기로 다시 저장되지 않게 합니다.
      if (sharedText) router.replace(url);
      else router.push(url);
    } catch (error) {
      setMessage((error as Error).message);
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!sharedText || started.current) return;
    started.current = true;
    void save({ text: sharedText });
  }, [sharedText]);

  const source = { kakaoPlaceId: question?.share.kakaoPlaceId, sourceUrl: question?.share.url };

  function submitLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save({ text: new FormData(event.currentTarget).get("text") });
  }

  function submitManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void save({ ...source, name: form.get("name"), address: form.get("address") });
  }

  return (
    <section>
      {!question && (
        <form onSubmit={submitLink}>
          <p>
            <label>
              카카오맵에서 공유한 내용
              <br />
              <textarea name="text" rows={3} defaultValue={sharedText} required />
            </label>
          </p>
          <button type="submit" disabled={busy}>
            {busy ? "저장 중" : "저장"}
          </button>
        </form>
      )}

      {question && (
        <>
          {question.candidates.length > 0 && (
            <>
              <h3>어느 식당인가요?</h3>
              <ul>
                {question.candidates.map((store) => (
                  <li key={store.id}>
                    <button type="button" disabled={busy} onClick={() => save({ ...source, storeId: store.id })}>
                      {store.name}
                    </button>{" "}
                    {[store.category, store.address].filter(Boolean).join(" · ")}
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3>직접 입력</h3>
          <form onSubmit={submitManual}>
            <p>
              <label>
                이름 <input name="name" defaultValue={question.share.name ?? ""} required />
              </label>
            </p>
            <p>
              <label>
                주소 <input name="address" defaultValue={question.share.address ?? ""} />
              </label>
            </p>
            <button type="submit" disabled={busy}>
              저장
            </button>
          </form>
        </>
      )}
      {message && <p role="alert">{message}</p>}
    </section>
  );
}
