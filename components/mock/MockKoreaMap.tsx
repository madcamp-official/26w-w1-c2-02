import type { Summary } from "@/lib/mock/selectors";
import { useData } from "./MockProvider";

// 대전 중심부의 좌표를 임시 도식에 투영. 실제 행정 경계가 아닙니다.
export default function MockKoreaMap({
  rows,
  period
}: {
  rows: Summary[];
  period: string;
}) {
  const {
    openPlace
  } = useData();
  const dots = rows.flatMap(({
    place,
    visits
  }) => {
    const {
      lat,
      lng
    } = place;
    if (!place.address?.startsWith("대전") || lat === null || lng === null) return [];
    return [{
      place,
      x: (lng - 127.22) / .38 * 320,
      y: (36.5 - lat) / .32 * 230,
      highlight: !period || !!visits.length
    }];
  });
  return <article><h2>대전 지도</h2>
 <small>임시 도식 · {period ? "기간 내 방문" : "저장한 음식점"} {dots.filter(d => d.highlight).length}곳</small>
 <svg viewBox="0 0 320 230" width="100%" aria-label="대전 지역 음식점 위치">
 <path d="M43 90L70 35 105 30 121 10 150 29 169 15 200 47 246 24 272 57 249 96 286 138 250 172 212 156 193 210 148 197 120 216 80 188 56 143 25 137Z" fill="#f4e5d5" stroke="#d68861" />
 <path d="M145 24 Q115 65 154 106 T164 195 M52 139 L154 106 237 56" fill="none" stroke="white" strokeWidth="3" />
 {dots.map(({
        place,
        x,
        y,
        highlight
      }) => <g key={place.id} role="button" tabIndex={0} aria-label={place.name} onClick={() => openPlace(place.id)} onKeyDown={e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPlace(place.id);
        }
      }}>
 <circle cx={x} cy={y} r="14" fill="transparent" /><circle cx={x} cy={y} r="8" fill={highlight ? "#9c3524" : "#aaa"} stroke="white" /></g>)}
 </svg>
 {dots.map(({
      place,
      highlight
    }) => <button key={place.id} className="plain" onClick={() => openPlace(place.id)}>{highlight ? "●" : "○"} {place.name}</button>)}
 <small>전국 통계 중 대전 좌표만 표시합니다.</small></article>;
}
