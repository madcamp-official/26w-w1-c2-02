// 통계 화면을 확인할 때 쓰는 가짜 방문 기록을 만듭니다. 내 컴퓨터의 DB에서만 동작합니다.
// 사용법: npm run seed:visits
// 다시 실행하면 테스트 계정의 기록만 지우고 새로 만듭니다. 다른 계정은 건드리지 않습니다.
import { createClient } from "@supabase/supabase-js";

const EMAIL = "stats-test@example.com";
const PASSWORD = "stats-test";
const DAY = 24 * 60 * 60 * 1000;
const MAX_RESTAURANTS = 20;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  console.error("내 컴퓨터의 DB가 아니어서 멈췄습니다. .env.local의 NEXT_PUBLIC_SUPABASE_URL을 확인해 주세요.");
  process.exit(1);
}

const db = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const credentials = { email: EMAIL, password: PASSWORD };
const { error: loginError } = await db.auth.signInWithPassword(credentials);
if (loginError) {
  const { error } = await db.auth.signUp(credentials);
  if (error) throw error;
}

// 실행할 때마다 같은 결과가 나오는 0 이상 1 미만의 값
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);
const koreanDay = (date: Date) => new Date(date.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);

const { data: restaurants } = await db
  .from("restaurants")
  .select("restaurant_id")
  .order("restaurant_id")
  .limit(1000)
  .throwOnError();
const { data: items } = await db.from("rating_items").select("id").eq("is_active", true).order("id").throwOnError();

// 데이터가 많으면 골고루 섞이도록 일정한 간격으로 고릅니다.
const step = Math.max(1, Math.floor(restaurants.length / MAX_RESTAURANTS));
const picked = restaurants.filter((_, index) => index % step === 0).slice(0, MAX_RESTAURANTS);
const newPlaces = [
  ...picked.map(({ restaurant_id }) => ({ restaurant_id, custom_name: null, custom_category: null })),
  { restaurant_id: null, custom_name: "직접 입력한 식당", custom_category: "한식" },
].map((place) => ({ ...place, created_at: daysAgo(450 + Math.floor(random() * 120)).toISOString() }));

await db.from("places").delete().gt("id", 0).throwOnError(); // 권한 규칙(RLS) 때문에 테스트 계정의 식당만 지워집니다.
const { data: places } = await db.from("places").insert(newPlaces).select("id").throwOnError();

const newVisits = places.flatMap(({ id }, index) =>
  Array.from({ length: 2 + ((index * 5) % 9) }, () => ({
    place_id: id,
    visited_on: koreanDay(daysAgo(Math.floor(random() * 450))),
    memo: "통계 확인용 가짜 기록",
  })),
);
const { data: visits } = await db.from("visits").insert(newVisits).select("id").throwOnError();

// 네 번에 한 번은 메모만 남긴 기록으로 둡니다.
const newRatings = visits
  .filter((_, index) => index % 4 !== 3)
  .flatMap(({ id }) => items.map((item) => ({ visit_id: id, item_id: item.id, score: 2 + Math.floor(random() * 7) / 2 })));
await db.from("ratings").insert(newRatings).throwOnError();

console.log(`완료: 식당 ${places.length}곳, 기록 ${visits.length}개`);
console.log(`로그인: ${EMAIL} / ${PASSWORD}`);
