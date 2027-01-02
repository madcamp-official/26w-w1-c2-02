import { cookies } from "next/headers";
import AndroidInstall from "@/components/AndroidInstall";
import LogoutButton from "@/components/LogoutButton";
import PlaceList from "@/components/PlaceList";
import SavePlace from "@/components/SavePlace";
import { listPlaces } from "@/lib/places";
import { SORT_COOKIE, toSort } from "@/lib/sort-places";
import { createClient } from "@/lib/supabase/server";

// 메모 페이지(메인)
export default async function MemoPage() {
  const db = await createClient();
  const [places, { data: profile }] = await Promise.all([
    listPlaces(db),
    db.from("profiles").select("nickname").maybeSingle<{ nickname: string }>(),
  ]);
  const savedSort = toSort((await cookies()).get(SORT_COOKIE)?.value);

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
      {places.length > 0 ? (
        <PlaceList places={places} savedSort={savedSort} />
      ) : (
        <p>아직 저장한 식당이 없습니다.</p>
      )}
    </main>
  );
}
