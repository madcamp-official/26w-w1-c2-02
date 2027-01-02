import type { Metadata } from "next";
import Link from "next/link";
import ParamSelect from "@/components/ParamSelect";
import PlaceMap from "@/components/PlaceMap";
import { KindBars, TimelineBars } from "@/components/StatsBars";
import styles from "@/components/Stats.module.css";
import { listStatsPlaces } from "@/lib/places";
import { latestRating } from "@/lib/ratings";
import { filterByPeriod, getStats, listPeriods, periodLabel, toPeriod, visitDays } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "통계" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// 고른 기간은 주소(?period=2027-01)에 남아, 다른 화면에 다녀와도 유지됩니다.
export default async function StatsPage({ searchParams }: Props) {
  const params = await searchParams;
  const db = await createClient();
  const places = await listStatsPlaces(db);

  if (places.length === 0) {
    return (
      <main>
        <h1>통계</h1>
        <p>
          아직 저장한 식당이 없습니다. <Link href="/">메모</Link>에서 식당을 추가하면 통계가 나타납니다.
        </p>
      </main>
    );
  }

  const periods = listPeriods(places);
  const period = toPeriod(params.period, periods);
  const stats = getStats(places, period);
  const toOption = (value: string) => ({ value, label: periodLabel(value) });

  const mapPlaces = filterByPeriod(places, period).map((place) => {
    const { id, name, lat, lng, visits } = place;
    return { id, name, lat, lng, score: latestRating(visits), visitCount: visitDays(place).length };
  });

  return (
    <main className={styles.page}>
      <h1>통계</h1>
      <ParamSelect
        name="period"
        label="조회 기간"
        value={period}
        groups={[
          { options: [toOption("")] },
          { label: "연도별", options: periods.years.map(toOption) },
          { label: "월별", options: periods.months.map(toOption) },
        ]}
      />

      {/* 저장한 음식점 수는 조회 기간과 관계없이 항상 전체입니다. */}
      <dl className={styles.summary}>
        <div>
          <dt>저장한 음식점</dt>
          <dd>{places.length}곳</dd>
        </div>
        <div>
          <dt>총 방문</dt>
          <dd>{stats.visitCount}회</dd>
        </div>
      </dl>

      <h2>내 맛집 지도</h2>
      <p>{period === "" ? "저장한 식당을 모두 표시합니다." : `${periodLabel(period)}에 방문한 식당만 표시합니다.`}</p>
      {/* 기간을 바꾸면 확대한 지도와 고른 식당을 처음 상태로 되돌립니다. */}
      <PlaceMap key={period} places={mapPlaces} />

      {stats.visitCount === 0 ? (
        <p>이 기간에는 방문 기록이 없습니다.</p>
      ) : (
        <>
          <h2>음식 종류별 방문</h2>
          <KindBars bars={stats.kinds} />

          <h2>{period === "" ? "연도별" : period.length === 4 ? "월별" : "일별"} 방문</h2>
          <TimelineBars bars={stats.timeline} />
        </>
      )}
    </main>
  );
}
