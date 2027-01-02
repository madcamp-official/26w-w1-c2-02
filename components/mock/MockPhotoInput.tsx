import { useState } from "react";
async function thumbnail(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", .7);
  } finally {
    bitmap.close();
  }
}
export default function MockPhotoInput({
  photos,
  set,
  busy,
  loading
}: {
  photos: string[];
  set: (v: string[]) => void;
  busy: boolean;
  loading: (v: boolean) => void;
}) {
  const [error, report] = useState("");
  return <><label>사진 추가<input type="file" accept="image/*" multiple disabled={busy} onChange={async e => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        loading(true);
        report("");
        try {
          const result = photos.slice();
          for (const f of files) result.push(await thumbnail(f));
          set(result);
        } catch {
          report("사진을 읽지 못했어요. 다른 이미지를 선택해 주세요.");
        } finally {
          loading(false);
        }
      }} /></label>
 <small>{busy ? "사진 축소 중…" : "이 브라우저에 축소 저장됩니다. 테스트 사진을 사용하세요."}</small>
 {error && <p role="alert">{error}</p>}
 <div className="photos">{photos.map((src, i) => <button type="button" key={i} disabled={busy} onClick={() => set(photos.filter((_, j) => i !== j))}><img src={src} alt={"사진 " + (i + 1)} />제거</button>)}</div></>;
}
