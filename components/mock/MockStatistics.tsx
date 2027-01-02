"use client";

import { useState } from "react";
import { statistics } from "@/lib/mock/statistics";
import { stars } from "@/lib/mock/selectors";
import { useData } from "./MockProvider";
import MockKoreaMap from "./MockKoreaMap";
function Bars({
  title,
  items
}: {
  title: string;
  items: [string, number][];
}) {
  const max = Math.max(1, ...items.map(x => x[1]));
  return <details open><summary>{title}</summary>{items.map(([name, n]) => <div key={name}>
 {name} · {n}회<progress aria-label={name} value={n} max={max} /></div>)}</details>;
}
export default function MockStatistics() {
  const {
    data,
    openPlace
  } = useData();
  const [mode, set] = useState(0);
  const [period, choose] = useState("");
  const [ratings, tab] = useState(false);
  const [selected, pick] = useState(0);
  const dates = Object.values(data.visitsByPlace).flat().map(v => v.visited_on).sort().reverse();
  const options = Array.from(new Set(dates.map(d => d.slice(0, mode))));
  const s = statistics(data, period);
  const current = s.visited.find(r => r.place.id === selected) ?? s.visited[0];
  return <>
 <h1>나의 통계</h1>
 {[0, 7, 4].map((n, i) => <button key={n} aria-pressed={mode === n} onClick={() => {
      set(n);
      choose(n ? (dates[0] || new Date().toISOString()).slice(0, n) : "");
    }}>{["전체", "월별", "연도별"][i]}</button>)}
 {mode === 7 ? <label>조회 월<input type="month" value={period} onChange={e => {
        if (e.target.value) choose(e.target.value);
      }} /></label> : mode === 4 && <label>조회 연도<select value={period} onChange={e => choose(e.target.value)}>
 {Array.from(new Set([period, ...options])).map(x => <option key={x}>{x}</option>)}</select></label>}
 <div className="grid totals"><article>{mode ? "방문한" : "저장한"} 음식점<h2>{mode ? s.visited.length : s.rows.length}곳</h2></article>
 <article>방문 횟수<h2>{s.total}회</h2></article></div>
 {current && <article><h2>자주 방문한 음식점</h2>
 {s.frequent.map(r => <p key={r.place.id}><button className="plain name" onClick={() => openPlace(r.place.id)}>{r.place.name}</button> · {r.visits.length}회</p>)}</article>}
 <MockKoreaMap rows={s.rows} period={period} />
 <button aria-pressed={!ratings} onClick={() => tab(false)}>방문 패턴</button>
 <button aria-pressed={ratings} onClick={() => tab(true)}>평가 분석</button>
 {!current ? <p>해당 기간에 메모가 없습니다.</p> : ratings ? <>
 <article><h2>항목별 평균</h2>{s.averages.map(c => <span key={c.id} className="tag">{c.name} {stars(c.score)}</span>)}
 <h2>평가가 높은 음식점</h2>{!s.highest.length && "평점 없음"}
 {s.highest.map(r => <p key={r.place.id}><button className="plain name" onClick={() => openPlace(r.place.id)}>{r.place.name}</button> · {stars(r.average)}</p>)}</article>
 <article><h2>방문별 평점 변화</h2>
 <select aria-label="음식점" value={current.place.id} onChange={e => pick(+e.target.value)}>
 {s.visited.map(r => <option key={r.place.id} value={r.place.id}>{r.place.name}</option>)}</select>
 {current.visits.slice().reverse().map(v => <p key={v.id}>{v.visited_on}<br />
 {data.ratingsByVisit[v.id].map(r => <span key={r.criterionId} className="tag">{r.criterionName} {stars(r.score)}</span>)}</p>)}</article></> : <>
  <Bars title="음식 종류별 방문" items={s.food} /><Bars title="지역별 방문" items={s.regions} />
 <Bars title="기간별 방문 변화" items={s.trend} /></>}
 
 </>;
}
