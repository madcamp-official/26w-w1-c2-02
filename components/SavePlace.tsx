"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { SaveResult } from "@/lib/places";
import PlaceFormDialog, { type PlaceInput } from "./PlaceFormDialog";
import { postJson } from "./post-json";

type NeedsInput = Extract<SaveResult, { status: "needs_input" }>;

// 카카오맵의 공유하기로 복사한 링크를 붙여넣거나, 직접 적어서 식당을 저장합니다.
// 링크로 식당을 찾지 못하면 링크에서 읽은 이름과 주소를 채운 등록 창을 엽니다.
// sharedText가 있으면(안드로이드 공유 메뉴) 붙여넣지 않아도 바로 저장합니다.
export default function SavePlace({ sharedText }: { sharedText?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  // 등록 창. 닫혀 있으면 null, 링크 없이 직접 등록하면 "blank"입니다.
  const [dialog, setDialog] = useState<NeedsInput | "blank" | null>(null);
  const started = useRef(false);

  async function save(body: object) {
    setBusy(true);
    setMessage("");
    try {
      const result = await postJson<SaveResult>("/api/places", body);
      if (result.status === "needs_input") {
        setDialog(result);
        setBusy(false);
        return;
      }
      router.refresh(); // 뒤로 가도 목록에 새 식당이 보이게 합니다.
      const url = `/places/${result.placeId}`;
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

  const share = dialog === "blank" ? undefined : dialog?.share;
  const source = { kakaoPlaceId: share?.kakaoPlaceId, sourceUrl: share?.url };

  function submitLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save({ text: new FormData(event.currentTarget).get("text") });
  }

  function openDialog(next: "blank" | null) {
    setMessage("");
    setDialog(next);
  }

  return (
    <section>
      <form onSubmit={submitLink}>
        {!sharedText && (
          <ol>
            <li>카카오맵에서 식당을 찾아 공유하기를 누릅니다.</li>
            <li>링크를 복사해 아래 칸에 붙여넣습니다.</li>
          </ol>
        )}
        <p>
          <label>
            카카오맵 링크
            <br />
            {/* 이름과 링크가 여러 줄로 복사되기도 해서 한 줄 입력칸을 쓰지 않습니다. */}
            <textarea
              name="text"
              rows={3}
              defaultValue={sharedText}
              placeholder="https://kko.to/..."
              inputMode="url"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              required
            />
          </label>
        </p>
        <button type="submit" disabled={busy}>
          {busy ? "저장 중" : "저장"}
        </button>{" "}
        <button type="button" disabled={busy} onClick={() => openDialog("blank")}>
          링크 없이 직접 등록
        </button>
      </form>
      {message && !dialog && <p role="alert">{message}</p>}

      {dialog && (
        <PlaceFormDialog
          initial={{ name: share?.name ?? "", address: share?.address ?? "", link: share?.url ?? "" }}
          candidates={dialog === "blank" ? [] : dialog.candidates}
          fromLink={dialog !== "blank"}
          busy={busy}
          message={message}
          onPick={(store) => save({ ...source, storeId: store.id })}
          onSubmit={(input: PlaceInput) => save({ ...source, ...input })}
          onClose={() => openDialog(null)}
        />
      )}
    </section>
  );
}
