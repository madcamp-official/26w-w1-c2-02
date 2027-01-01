import Link from "next/link";
import { notFound } from "next/navigation";
import MemoForm from "@/components/MemoForm";
import { getPlace, listVisits } from "@/lib/places";
import { createClient } from "@/lib/supabase/server";

export default async function PlacePage({ params }: { params: Promise<{ id: string }> }) {
  const placeId = Number((await params).id);
  if (!Number.isSafeInteger(placeId)) notFound();

  const db = await createClient();
  const [place, visits] = await Promise.all([getPlace(db, placeId), listVisits(db, placeId)]);
  if (!place) notFound();

  return (
    <main>
      <p>
        <Link href="/">내 식당 목록</Link>
      </p>
      <h1>{place.name}</h1>
      <dl>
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

      <h2>오늘의 메모</h2>
      <MemoForm placeId={place.id} />

      <h2>지난 기록 ({visits.length})</h2>
      {visits.length === 0 && <p>아직 메모가 없습니다.</p>}
      <ul>
        {visits.map((visit) => (
          <li key={visit.id}>
            <time dateTime={visit.visited_on}>{visit.visited_on}</time>
            <p style={{ whiteSpace: "pre-wrap" }}>{visit.memo}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
