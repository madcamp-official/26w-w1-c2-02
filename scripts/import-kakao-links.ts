// 가게와 카카오맵 장소의 매핑을 kakao_links에 넣습니다. 가게가 먼저 있어야 하므로 import-stores.ts 다음에 실행합니다.
// 사용법: npm run import:links -- kakao_links.csv
// 확정(confirmed)과 후보(candidate)를 모두 넣습니다. 이미 확정된 매핑은 앱이 채운 것일 수 있어 바꾸지 않습니다.
import { createAdminClient } from "../lib/supabase/admin.ts";
import { readCsv } from "./read-csv.ts";

type Link = { store_id: number; kakao_place_id: string; status: string };
type StoreRow = { id: number; public_id: string; link: Omit<Link, "store_id"> | null };

const COLUMNS = ["kakao_place_id", "restaurant_id", "status"];
const PAGE_SIZE = 1000;
const BATCH_SIZE = 500;

const file = process.argv[2];
if (!file) {
  console.error("사용법: npm run import:links -- kakao_links.csv");
  process.exit(1);
}

const db = createAdminClient();

const stores = new Map<string, StoreRow>(); // 상가업소번호 → 가게
const confirmedStores = new Map<string, number>(); // 확정된 카카오 ID → 가게
for (let lastId = 0; ; ) {
  const { data } = await db
    .from("stores")
    .select("id, public_id, link:kakao_links(kakao_place_id, status)")
    .gt("id", lastId)
    .order("id")
    .limit(PAGE_SIZE)
    .overrideTypes<StoreRow[], { merge: false }>()
    .throwOnError();
  if (data.length === 0) break;
  for (const store of data) {
    stores.set(store.public_id, store);
    if (store.link?.status === "confirmed") confirmedStores.set(store.link.kakao_place_id, store.id);
  }
  lastId = data[data.length - 1].id;
}

const links: Link[] = [];
const count: Record<string, number> = { confirmed: 0, candidate: 0 };
const unknownStores: string[] = [];
const conflicts: string[] = [];
let kept = 0;

for await (const { restaurant_id, kakao_place_id, status } of readCsv(file, () => COLUMNS)) {
  if (!(status in count)) throw new Error(`알 수 없는 status입니다: ${status} (${restaurant_id})`);

  const store = stores.get(restaurant_id);
  if (!store) {
    unknownStores.push(restaurant_id);
    continue;
  }
  const isSaved = store.link?.status === "confirmed";
  const owner = status === "confirmed" ? confirmedStores.get(kakao_place_id) : undefined;
  if (status === "confirmed" && owner !== store.id && (isSaved || owner !== undefined)) {
    conflicts.push(`${restaurant_id} → ${kakao_place_id}`);
    continue;
  }
  if (isSaved) {
    kept++;
    continue;
  }
  if (status === "confirmed") confirmedStores.set(kakao_place_id, store.id);
  links.push({ store_id: store.id, kakao_place_id, status });
  count[status]++;
}

for (let i = 0; i < links.length; i += BATCH_SIZE) {
  await db.from("kakao_links").upsert(links.slice(i, i + BATCH_SIZE), { onConflict: "store_id" }).throwOnError();
}

console.log(`완료: 확정 ${count.confirmed}건, 후보 ${count.candidate}건 저장. 이미 확정되어 그대로 둔 매핑 ${kept}건`);
if (unknownStores.length > 0) {
  console.warn(`stores에 없는 가게라서 건너뜀 ${unknownStores.length}건. import:stores를 먼저 실행했는지 확인하세요.`);
}
if (conflicts.length > 0) {
  console.warn(`이미 확정된 매핑과 달라서 건너뜀 ${conflicts.length}건:\n${conflicts.join("\n")}`);
}
