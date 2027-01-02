import { useState } from "react";
import MockPhotoInput from "./MockPhotoInput";
import type { Visit } from "@/lib/places";
import type { MockData, Rating } from "@/lib/mock/types";
import { active } from "@/lib/mock/selectors";
import { useData } from "./MockProvider";
import MockRatingInput from "./MockRatingInput";
export type Entry = {
  visited_on: string;
  memo: string;
  ratings: Rating[];
  photos: string[];
};
export function writeMemo(d: MockData, id: number, entry: Entry, existing?: number) {
  const visitId = existing ?? d.nextId++;
  const {
    ratings,
    photos,
    ...fields
  } = entry;
  const list = d.visitsByPlace[id].filter(v => v.id !== visitId);
  list.push({
    ...fields,
    id: visitId
  });
  d.visitsByPlace[id] = list.sort((a, b) => b.visited_on.localeCompare(a.visited_on) || b.id - a.id);
  d.ratingsByVisit[visitId] = ratings;
  (d.photosByVisit ??= {})[visitId] = photos;
}
type Props = {
  visit?: Visit;
  children?: React.ReactNode;
  save: (fields: FormData, entry?: Entry) => void;
  infoOnly?: boolean;
};
export default function MockMemoForm({
  visit,
  children,
  save,
  infoOnly
}: Props) {
  const {
    data
  } = useData();
  const [photos, setPhotos] = useState<string[]>(visit ? data.photosByVisit?.[visit.id] ?? [] : []);
  const [busy, loading] = useState(false);
  const previous = visit ? data.ratingsByVisit[visit.id] : [];
  const ratings = active(data).map(c => ({
    criterionId: c.id,
    criterionName: c.name,
    score: previous.find(r => r.criterionId === c.id)?.score ?? null
  }));
  const archived = previous.filter(r => !ratings.some(a => a.criterionId === r.criterionId));
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Seoul"
  });
  const inputs = <>
 <label>방문일<input type="date" name="date" defaultValue={visit?.visited_on ?? today} /></label>
 <label>개인 메모<textarea name="memo" rows={3} defaultValue={visit?.memo} /></label>
 <MockPhotoInput photos={photos} set={setPhotos} busy={busy} loading={loading} />
 <h2>나의 평가</h2><small>별 왼쪽은 반 점, 오른쪽은 한 점이에요.</small>
 <div>{ratings.map(r => <MockRatingInput key={r.criterionId} rating={r} />)}</div>
 {archived.length > 0 && <small>삭제된 기준의 과거 평점은 유지됩니다.</small>}</>;
  return <form onSubmit={e => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    if (infoOnly) return save(f);
    const memo = String(f.get("memo") ?? "").trim();
    const scores = ratings.map(r => {
      const v = f.get("score" + r.criterionId);
      const old = previous.find(p => p.criterionId === r.criterionId);
      return {
        ...(old ?? r),
        score: v ? Number(v) : null
      };
    }).concat(archived);
    if (!memo && !photos.length && !scores.some(r => r.score !== null)) {
      if (children) return save(f);
      return alert("글, 사진 또는 평점을 입력해 주세요.");
    }
    save(f, {
      memo,
      visited_on: String(f.get("date") || today),
      photos,
      ratings: scores
    });
  }}>
 {children}
 {!infoOnly && (children ? <details onInvalidCapture={e => {
      e.currentTarget.open = true;
    }}><summary>메모도 함께 작성하기 (선택)</summary>{inputs}</details> : inputs)}
 <button disabled={busy} className="primary">저장</button></form>;
}
