// 공공데이터 "소상공인시장진흥공단_상가(상권)정보" CSV에서 음식점과 카페를 통합 DB(stores)에 넣습니다.
// 사용법: npm run import:stores -- 파일.csv
// 같은 파일이나 새 파일을 다시 넣으면 상가업소번호 기준으로 갱신하고, 채워 둔 카카오 ID는 유지합니다.
import { createReadStream } from "node:fs";
import { parse } from "csv-parse";
import { addressKey, nameKey } from "../lib/normalize.ts";
import { createAdminClient } from "../lib/supabase/admin.ts";

const COLUMNS = ["상가업소번호", "상호명", "지점명", "상권업종대분류명", "상권업종소분류명", "지번주소", "도로명주소", "경도", "위도"];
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

const rows = createReadStream(file).pipe(
  parse({
    bom: true,
    columns: (header: string[]) => {
      const missing = COLUMNS.filter((column) => !header.includes(column));
      if (missing.length > 0) {
        throw new Error(`필요한 열이 없습니다: ${missing.join(", ")}. UTF-8로 저장된 상가정보 CSV인지 확인하세요.`);
      }
      return header;
    },
  }),
);

for await (const row of rows as AsyncIterable<Record<string, string>>) {
  if (row.상권업종대분류명 !== "음식") continue;
  const name = [row.상호명, row.지점명].filter(Boolean).join(" ");
  batch.push({
    public_id: row.상가업소번호,
    name,
    category: row.상권업종소분류명 || null,
    address: row.도로명주소 || null,
    lot_address: row.지번주소 || null,
    lat: Number(row.위도) || null,
    lng: Number(row.경도) || null,
    name_key: nameKey(name),
    address_key: addressKey(row.도로명주소),
    lot_address_key: addressKey(row.지번주소),
  });
  if (batch.length === BATCH_SIZE) await flush();
}
await flush();
console.log(`완료: 음식점·카페 ${count}곳`);
