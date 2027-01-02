"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PlaceDetail } from "@/lib/places";
import PlaceFormDialog from "./PlaceFormDialog";
import { patchJson } from "./post-json";

// 저장한 식당의 이름, 업종, 주소, 카카오맵 링크를 고칩니다. 메모와 평점은 그대로 남습니다.
export default function EditPlace({ place }: { place: PlaceDetail }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function toggle(next: boolean) {
    setMessage("");
    setOpen(next);
  }

  async function save(values: object) {
    setBusy(true);
    setMessage("");
    try {
      await patchJson(`/api/places/${place.id}`, values);
      toggle(false);
      router.refresh();
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <button type="button" onClick={() => toggle(true)}>
        정보 수정
      </button>
      {open && (
        <PlaceFormDialog
          title="음식점 정보 수정"
          initial={{
            name: place.name,
            category: place.custom.category ?? "",
            subcategory: place.custom.subcategory ?? "",
            address: place.address ?? "",
            link: place.mapUrl ?? "",
          }}
          original={place.original}
          busy={busy}
          message={message}
          onSubmit={save}
          onClose={() => toggle(false)}
        />
      )}
    </>
  );
}
