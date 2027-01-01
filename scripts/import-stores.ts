// 음식점과 카페 정보를 통합 DB(stores)에 넣습니다.
// 사용법: npm run import:stores -- 파일.csv
//   파일.csv: 대전 식당 목록(restaurants.csv) 또는 공공데이터 "소상공인시장진흥공단_상가(상권)정보" CSV
// 같은 파일이나 새 파일을 다시 넣으면 상가업소번호 기준으로 갱신합니다.
// 카카오 ID 매핑은 import-kakao-links.ts로 따로 넣습니다.
import { addressKey, nameKey } from "../lib/normalize.ts";
import { createAdminClient } from "../lib/supabase/admin.ts";
import { readCsv } from "./read-csv.ts";

// stores의 값 → CSV의 열 이름
const RESTAURANT_COLUMNS = {
  id: "restaurant_id",
  name: "name",
  branch: "branch",
  category: "subcategory",
  lotAddress: "jibun_address",
  address: "road_address",
  lng: "lng",
  lat: "lat",
};
const PUBLIC_DATA_COLUMNS: typeof RESTAURANT_COLUMNS = {
  id: "상가업소번호",
  name: "상호명",
  branch: "지점명",
  category: "상권업종소분류명",
  lotAddress: "지번주소",
  address: "도로명주소",
  lng: "경도",
  lat: "위도",
};
const PUBLIC_DATA_TYPE = "상권업종대분류명"; // 음식점이 아닌 가게도 들어 있어 걸러야 합니다.
const BATCH_SIZE = 500;

const file = process.argv[2];
if (!file) {
  console.error("사용법: npm run import:stores -- 파일.csv");
  process.exit(1);
}

const db = createAdminClient();
let batch: object[] = [];
let count = 0;

async function flush() {
  if (batch.length === 0) return;
  await db.from("stores").upsert(batch, { onConflict: "public_id" }).throwOnError();
  count += batch.length;
  batch = [];
  console.log(`${count}곳 저장`);
}

let columns = RESTAURANT_COLUMNS;
const rows = readCsv(file, (header) => {
  if (header.includes(RESTAURANT_COLUMNS.id)) return Object.values(RESTAURANT_COLUMNS);
  columns = PUBLIC_DATA_COLUMNS;
  return [...Object.values(PUBLIC_DATA_COLUMNS), PUBLIC_DATA_TYPE];
});

for await (const row of rows) {
  if (columns === PUBLIC_DATA_COLUMNS && row[PUBLIC_DATA_TYPE] !== "음식") continue;
  const name = [row[columns.name], row[columns.branch]].filter(Boolean).join(" ");
  batch.push({
    public_id: row[columns.id],
    name,
    category: row[columns.category] || null,
    address: row[columns.address] || null,
    lot_address: row[columns.lotAddress] || null,
    lat: Number(row[columns.lat]) || null,
    lng: Number(row[columns.lng]) || null,
    name_key: nameKey(name),
    address_key: addressKey(row[columns.address]),
    lot_address_key: addressKey(row[columns.lotAddress]),
  });
  if (batch.length === BATCH_SIZE) await flush();
}
await flush();
console.log(`완료: 음식점·카페 ${count}곳`);
