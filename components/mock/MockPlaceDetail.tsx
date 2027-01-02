"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { summarize, stars } from "@/lib/mock/selectors";
import { useData } from "./MockProvider";
import { Actions } from "./MockPlaceCard";
import More from "./MockMoreMenu";
import MockMemoForm, { writeMemo } from "./MockMemoForm";
export default function MockPlaceDetail({
  placeId: id,
  close
}: {
  placeId: number;
  close?: () => void;
}) {
  const {
    data,
    update
  } = useData();
  const router = useRouter();
  const [editing, set] = useState<number | null>(null);
  const item = summarize(data).find(r => r.place.id === id);
  if (!item) return <Link href="/mock">내 음식점으로</Link>;
  const {
    place,
    visits,
    average,
    scores
  } = item;
  const editor = <section className="editor"><div className="row"><h2>{editing ? "메모 수정" : "새 메모"}</h2>
 <button onClick={() => set(null)}>취소</button></div>
 <MockMemoForm key={editing} visit={visits.find(v => v.id === editing)} save={(_, entry) => {
      if (entry && update(d => writeMemo(d, id, entry, editing || undefined))) set(null);
    }} /></section>;
  return <>
 {!close && <><Link href="/mock">← 내 음식점</Link><h1>{place.name}</h1></>}
 <div className="inline"><strong>{place.category || "미분류"} · {visits.length}회 방문</strong>
 <Actions item={item} deleted={close ?? (() => router.replace("/mock"))} /></div>
 {place.address}{place.mapUrl && <div><small>카카오맵 링크 · {place.mapUrl}</small></div>}
 <h2>평균 평점　{stars(average)}</h2>
 {scores.map(c => <span key={c.id} className="tag">{c.name} {stars(c.score)}</span>)}
 {editing === 0 ? editor : <button className="primary wide" disabled={editing !== null} onClick={() => set(0)}>＋ 메모 추가</button>}
 <h2>지난 메모 {visits.length}개</h2>
 {visits.map(v => <article key={v.id}>{editing === v.id ? editor : <>
 <div className="row">{v.visited_on}{editing === null && <More label="메모" edit={() => set(v.id)} remove={() => {
            if (confirm("이 메모와 사진, 평점을 삭제할까요?")) update(d => {
              d.visitsByPlace[id] = visits.filter(x => x.id !== v.id);
              delete d.ratingsByVisit[v.id];
              delete d.photosByVisit?.[v.id];
            });
          }} />}</div>
 <p style={{
          whiteSpace: "pre-wrap"
        }}>{v.memo}</p>
 <div className="photos">{data.photosByVisit?.[v.id]?.map((src, i) => <img key={i} src={src} alt={"메모 사진 " + (i + 1)} />)}</div>
 {data.ratingsByVisit[v.id].map(r => <span className="tag" key={r.criterionId}>{r.criterionName} {stars(r.score)}</span>)}
 </>}</article>)}
 </>;
}
