import { useState } from "react";
import { active, stars, summarize } from "@/lib/mock/selectors";
import { rank } from "@/lib/mock/recommend";
import { useData } from "./MockProvider";
export function Past({
  id,
  name
}: {
  id: number;
  name: string;
}) {
  const {
    openPlace
  } = useData();
  return <button className="plain name" onClick={() => openPlace(id)}>{name}</button>;
}
export default function MockRanking() {
  const {
    data
  } = useData();
  const [key, set] = useState(0);
  const [reverse, flip] = useState(false);
  const list = rank(summarize(data), key).map((row, i) => ({
    ...row,
    no: i + 1
  }));
  return <>
 <div className="grid"><label>평가 기준<select value={key} onChange={e => set(+e.target.value)}>
 <option value={0}>종합 평점</option>{active(data).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label>정렬<select onChange={e => flip(!!e.target.value)}><option value="">높은 점수순</option><option value="low">낮은 점수순</option></select></label></div>
 {!list.length && <p>해당 기준의 평점이 없습니다.</p>}
 {(reverse ? list.reverse() : list).map(({
      place,
      score,
      no,
      visits
    }) => <article key={place.id}>
 <h2>{no}위 · <Past id={place.id} name={place.name} />　{stars(score)}</h2>
 {place.category || "미분류"} · {visits.length}회 방문　</article>)}
 </>;
}
