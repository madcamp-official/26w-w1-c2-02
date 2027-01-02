import Link from "next/link";
import { notFound } from "next/navigation";
import DeleteButton from "@/components/DeleteButton";
import EditPlace from "@/components/EditPlace";
import MemoForm from "@/components/MemoForm";
import MemoItem from "@/components/MemoItem";
import RatingTrend from "@/components/RatingTrend";
import { getPlace, listVisits } from "@/lib/places";
import { getTrends } from "@/lib/rating-trend";
import { latestRating, listRatingItems } from "@/lib/ratings";
import { createClient } from "@/lib/supabase/server";

export default async function PlacePage({ params }: { params: Promise<{ id: string }> }) {
  const placeId = Number((await params).id);
  if (!Number.isSafeInteger(placeId)) notFound();

  const db = await createClient();
  const [place, visits, ratingItems] = await Promise.all([
    getPlace(db, placeId),
    listVisits(db, placeId),
    listRatingItems(db),
  ]);
  if (!place) notFound();
  const rating = latestRating(visits);
  const trends = getTrends(visits, ratingItems);

  return (
    <main>
      <p>
        <Link href="/">내 식당 목록</Link>
      </p>
      <h1>{place.name}</h1>
      <dl>
        <dt>최근 평점</dt>
        <dd>{rating !== null ? `★ ${rating.toFixed(1)}` : "아직 없음"}</dd>
        <dt>분류</dt>
        <dd>{place.category ?? "정보 없음"}</dd>
        <dt>주소</dt>
        <dd>{place.address ?? "정보 없음"}</dd>
        <dt>좌표</dt>
        <dd>{place.lat !== null && place.lng !== null ? `${place.lat}, ${place.lng}` : "정보 없음"}</dd>
      </dl>
      {place.mapUrl && (
        <p>
          <a href={place.mapUrl} target="_blank" rel="noreferrer">
            카카오맵에서 열기
          </a>
        </p>
      )}

      <EditPlace place={place} />

      <MemoForm placeId={place.id} ratingItems={ratingItems} />

      {trends.length > 0 && (
        <>
          <h2>평가 변화</h2>
          <RatingTrend trends={trends} />
        </>
      )}

      <h2>지난 기록 ({visits.length})</h2>
      {visits.length === 0 && <p>아직 기록이 없습니다.</p>}
      <ul>
        {visits.map((visit) => (
          <li key={visit.id}>
            <time dateTime={visit.visited_on}>{visit.visited_on}</time>
            <MemoItem
              url={`/api/places/${place.id}/visits/${visit.id}`}
              memo={visit.memo}
              ratings={visit.ratings}
              photos={visit.photos}
              ratingItems={ratingItems}
            />
          </li>
        ))}
      </ul>

      <h2>식당 삭제</h2>
      <DeleteButton
        url={`/api/places/${place.id}`}
        label="이 식당 삭제"
        question={
          visits.length > 0
            ? `이 식당과 기록 ${visits.length}개를 모두 삭제할까요? 되돌릴 수 없습니다.`
            : "이 식당을 삭제할까요? 되돌릴 수 없습니다."
        }
        nextUrl="/"
      />
    </main>
  );
}
