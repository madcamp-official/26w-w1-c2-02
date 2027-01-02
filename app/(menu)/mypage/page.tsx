import type { Metadata } from "next";
import RatingItemEditor from "@/components/RatingItemEditor";
import { listRatingItems } from "@/lib/ratings";
import { createClient } from "@/lib/supabase/server";
import AndroidInstall from "@/components/AndroidInstall";
import LogoutButton from "@/components/LogoutButton";

export const metadata: Metadata = { title: "마이페이지" };

export default async function MyPage() {
  const db = await createClient();
  return (
    <main>
      <h1>마이페이지</h1>

      <h2>평점 항목</h2>
      <p>
        식당을 평가할 때 쓰는 항목입니다. 항목을 빼도 이미 매긴 평점은 지난 기록에 남고, 같은 이름으로 다시 추가할 수
        있습니다.
      </p>
      <AndroidInstall />
      <RatingItemEditor items={await listRatingItems(db)} />
      <LogoutButton />
    </main>
  );
}
