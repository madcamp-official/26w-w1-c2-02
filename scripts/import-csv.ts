// CSV를 열 이름과 값 그대로 같은 모양의 테이블에 넣습니다.
// 사용법: npm run import:restaurants -- restaurants.csv
//         npm run import:links -- kakao_links.csv
// 같은 파일이나 새 파일을 다시 넣으면 restaurant_id 기준으로 덮어씁니다.
import { createReadStream } from "node:fs";
import { parse } from "csv-parse";
import { createAdminClient } from "../lib/supabase/admin.ts";

const BATCH_SIZE = 500;

const [table, file] = process.argv.slice(2);
if (!["restaurants", "kakao_links"].includes(table) || !file) {
  console.error("사용법: npm run import:restaurants -- restaurants.csv 또는 npm run import:links -- kakao_links.csv");
  process.exit(1);
}

const db = createAdminClient();
let batch: object[] = [];
let count = 0;

async function flush() {
  if (batch.length === 0) return;
  await db.from(table).upsert(batch, { onConflict: "restaurant_id" }).throwOnError();
  count += batch.length;
  batch = [];
}

// 빈 칸은 null로 넣습니다.
const rows = createReadStream(file).pipe(parse({ bom: true, columns: true, cast: (value) => value || null }));
for await (const row of rows) {
  batch.push(row);
  if (batch.length === BATCH_SIZE) await flush();
}
await flush();
console.log(`완료: ${table}에 ${count}줄 저장`);
