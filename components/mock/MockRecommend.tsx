"use client";

import { useRef, useState } from "react";
import type { Point } from "@/lib/mock/distance";
import { active, categories, stars, summarize } from "@/lib/mock/selectors";
import { recommend } from "@/lib/mock/recommend";
import MockRanking, { Past } from "./MockRanking";
import { useData } from "./MockProvider";
export default function MockRecommend() {
  const {
    data
  } = useData();
  const criteria = active(data);
  const [ranking, tab] = useState(false);
  const [food, setFood] = useState("");
  const [main, setMain] = useState(0);
  const [extras, setExtra] = useState<number[]>([0, 0]);
  const [point, locate] = useState<Point>();
  const [status, message] = useState("");
  const request = useRef(0);
  function clear() {
    request.current++;
    locate(undefined);
    message("");
  }
  function ask() {
    const token = ++request.current;
    const fail = () => {
      if (token === request.current) message("위치를 확인할 수 없어 거리를 제외했어요.");
    };
    if (!navigator.geolocation) return fail();
    message("위치 확인 중…");
    navigator.geolocation.getCurrentPosition(({
      coords
    }) => {
      if (token !== request.current) return;
      locate({
        lat: coords.latitude,
        lng: coords.longitude
      });
      message("");
    }, fail, {
      timeout: 10000
    });
  }
  const results = recommend(summarize(data), food, main, extras.filter(Boolean), point);
  return <>
 
 <button aria-pressed={!ranking} onClick={() => tab(false)}>오늘의 추천</button>
 <button aria-pressed={ranking} onClick={() => {
      clear();
      tab(true);
    }}>나의 맛집 순위</button>
 {ranking ? <MockRanking /> : <>
 <article><div className="grid">
 <label>먹고 싶은 음식<select value={food} onChange={e => setFood(e.target.value)}>
 <option value="">상관없음</option>{categories(data).map(c => <option key={c}>{c}</option>)}</select></label>
        </div>
 <h2>평가 기준</h2>
 {[main, ...extras].map((value, i, all) => <label className="inline" key={i}>{i + 1}순위
 <select value={value} onChange={e => {
            const id = Number(e.target.value);
            if (!i) setMain(id);else setExtra(extras.map((v, k) => k === i - 1 ? id : v));
          }}>
 <option value={0}>선택 안 함</option>
 {criteria.filter(c => value === c.id || !all.includes(c.id)).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
 </select></label>)}
 <small>테스트 추천에서는 2·3순위 비중이 같아요.</small>
 <p>가까운 음식점을 우대하려면 현재 위치가 필요해요. 위치는 저장하지 않습니다.</p>
 <button aria-pressed={!!point} onClick={point || status === "위치 확인 중…" ? clear : ask}>{point ? "거리 제외" : status === "위치 확인 중…" ? "요청 취소" : "현재 위치로 직선거리 고려"}</button>
 <span role="status">{status}</span></article>
 <h2>추천 결과 {results.length}곳</h2>
 <small>조건 변경 시 자동 계산 · 임시 점수 · 미평가 제외</small>
 {!results.length && <p>조건에 맞는 평점이 없습니다. 조건을 줄이거나 메모에 평점을 남겨 주세요.</p>}
 {results.map(({
        place,
        visits,
        km,
        relevant,
        score,
        reason
      }, i) => <article key={place.id}>
 <h2>{i + 1}위 · <Past id={place.id} name={place.name} />　{score.toFixed(2)}점</h2>
 {place.category || "미분류"} · {visits.length}회 방문 {point && (km === null ? "· 거리 미확인" : "· 직선거리 " + km.toFixed(2) + " km")}
 <p>{reason}</p>
 <div>{relevant.map(c => <span className="tag" key={c.id}>{c.name} {stars(c.score)}</span>)}</div>
 </article>)}</>}
 </>;
}
