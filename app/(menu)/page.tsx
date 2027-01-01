import Link from "next/link";
import AndroidInstall from "@/components/AndroidInstall";
import LogoutButton from "@/components/LogoutButton";
import SavePlace from "@/components/SavePlace";
import { listPlaces } from "@/lib/places";
import { createClient } from "@/lib/supabase/server";

// 메모 페이지(메인)
export default async function MemoPage() {
  const db = await createClient();
  const [places, { data: profile }] = await Promise.all([
    listPlaces(db),
    db.from("profiles").select("nickname").maybeSingle<{ nickname: string }>(),
  ]);

  return (
    <main>
      <h1>맛집 기록</h1>
      <p>
        {profile?.nickname} 님 <LogoutButton />
      </p>

      <h2>식당 추가</h2>
      <SavePlace />
      <AndroidInstall />

      <h2>내 식당 ({places.length})</h2>
      {places.length === 0 && <p>아직 저장한 식당이 없습니다.</p>}
      <ul>
        {places.map((place) => (
          <li key={place.id}>
            <Link href={`/places/${place.id}`}>{place.name}</Link>
            {place.category && ` · ${place.category}`}
            {place.address && ` · ${place.address}`}
          </li>
        ))}
      </ul>
    </main>
  );
}
