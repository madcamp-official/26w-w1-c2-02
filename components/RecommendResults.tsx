"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatDistance } from "@/lib/location";
import { filterByDistance } from "@/lib/recommend";
import { useLocationState } from "./LocationConsent";
import styles from "./Recommend.module.css";

export type Result = {
  id: number;
  name: string;
  score: number;
  detail: string; // 평가 기준별 점수
  info: string; // 분류와 주소
  lat: number | null;
  lng: number | null;
};
type Props = { results: Result[]; maxDistance: number | null; children: ReactNode };

// 추천 결과. 현재 위치는 브라우저만 알기 때문에, 서버가 점수순으로 준 식당을 여기서 거리로 거릅니다.
export default function RecommendResults({ results, maxDistance, children }: Props) {
  const { consent, location } = useLocationState();
  const from = location instanceof Error ? null : location;

  if (maxDistance !== null && !from) {
    return (
      <section>
        <h2>추천 결과</h2>
        {!consent && (
          <p>
            거리로 고르려면 현재 위치가 필요합니다. <Link href="/mypage">마이페이지</Link>에서 위치 정보 수집에 동의해 주세요.
          </p>
        )}
        {consent && !location && <p>현재 위치를 확인하면 결과가 나옵니다.</p>}
        {location && <p>현재 위치를 받지 못해 거리로 고를 수 없습니다. 거리를 상관없음으로 바꿔 보세요.</p>}
      </section>
    );
  }

  const shown = filterByDistance(results, from, maxDistance);
  const unknownCount = maxDistance === null ? 0 : results.filter(({ lat, lng }) => lat === null || lng === null).length;

  return (
    <section>
      <h2>추천 결과 ({shown.length})</h2>
      {children}
      {unknownCount > 0 && <p>주소나 좌표를 몰라 거리를 잴 수 없는 식당 {unknownCount}곳은 뺐습니다.</p>}
      {shown.length === 0 && (
        <p>추천할 식당이 없습니다. {maxDistance === null ? "음식 종류나 평가 기준을" : "거리나 음식 종류를"} 바꿔 보세요.</p>
      )}
      <ol className={styles.results}>
        {shown.map(({ id, name, score, detail, info, distance }, index) => (
          <li key={id}>
            <span className={styles.rank}>{index + 1}</span>
            <Link href={`/places/${id}`}>{name}</Link>
            <span className={styles.score}>★ {score.toFixed(2)}</span>
            <p>{detail}</p>
            <p>{[distance !== null && formatDistance(distance), info].filter(Boolean).join(" · ")}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
