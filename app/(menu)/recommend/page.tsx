import type { SupabaseClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import Link from "next/link";
import { LocationConsent } from "@/components/LocationConsent";
import RecommendForm from "@/components/RecommendForm";
import RecommendResults from "@/components/RecommendResults";
import styles from "@/components/Recommend.module.css";
import { fillCoords } from "@/lib/geocode";
import { listStatsPlaces } from "@/lib/places";
import { getLocationConsent } from "@/lib/profile";
import { listRatingItems } from "@/lib/ratings";
import {
  countRanks,
  filterByKind,
  listKindOptions,
  recommend,
  toCondition,
  type Condition,
  type RecommendPlace,
} from "@/lib/recommend";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "추천" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// 고른 조건은 주소에 남아, 추천한 식당을 보고 돌아와도 결과가 유지됩니다.
export default async function RecommendPage({ searchParams }: Props) {
  const params = await searchParams;
  const db = await createClient();
  const [places, ratingItems, locationConsent] = await Promise.all([
    listStatsPlaces(db),
    listRatingItems(db),
    getLocationConsent(db),
  ]);

  if (places.length === 0 || ratingItems.length === 0) {
    return (
      <main>
        <h1>추천</h1>
        <LocationConsent saved={locationConsent}>
          {places.length === 0 ? (
            <p>
              아직 저장한 식당이 없습니다. <Link href="/">메모</Link>에서 식당을 추가하고 별점을 매기면 추천해 드립니다.
            </p>
          ) : (
            <p>
              평가 기준이 없습니다. <Link href="/mypage">마이페이지</Link>에서 평가 기준을 추가해 주세요.
            </p>
          )}
        </LocationConsent>
      </main>
    );
  }

  const condition = toCondition(params, ratingItems);
  const isComplete = condition.items.length === countRanks(ratingItems);

  return (
    <main className={styles.page}>
      <h1>추천</h1>
      <LocationConsent saved={locationConsent}>
        <RecommendForm kinds={listKindOptions(places)} ratingItems={ratingItems} initial={condition} />
        {isComplete && <Results db={db} places={places} condition={condition} />}
      </LocationConsent>
    </main>
  );
}

type ResultsProps = { db: SupabaseClient; places: RecommendPlace[]; condition: Condition };

async function Results({ db, places, condition }: ResultsProps) {
  const recommended = recommend(places, condition);
  const located = await fillCoords(db, recommended.map(({ place }) => place));
  const results = recommended.map(({ score, parts }, index) => {
    const { id, name, category, address, lat, lng } = located[index];
    return {
      id,
      name,
      score,
      detail: parts.map((part) => `${part.name} ${part.score.toFixed(1)}${part.isRated ? "" : "(내 평균)"}`).join(" · "),
      info: [category, address].filter(Boolean).join(" · "),
      lat,
      lng,
    };
  });

  const unratedCount = filterByKind(places, condition).length - recommended.length;
  const itemNames = condition.items.map(({ name }) => name);
  const unusedNames = itemNames.filter((name) => recommended[0]?.parts.every((part) => part.name !== name));

  return (
    <RecommendResults results={results} maxDistance={condition.maxDistance}>
      {unratedCount > 0 && (
        <p>
          {itemNames.join(", ")} 별점이 하나도 없는 식당 {unratedCount}곳은 뺐습니다.
        </p>
      )}
      {unusedNames.length > 0 && <p>아직 별점을 매긴 적이 없는 기준은 계산에서 뺐습니다: {unusedNames.join(", ")}</p>}
    </RecommendResults>
  );
}
