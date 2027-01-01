import { createReadStream } from "node:fs";
import { parse } from "csv-parse";

// CSV를 한 줄씩 읽습니다. requiredColumns는 첫 줄(열 이름)을 보고 꼭 있어야 할 열을 돌려줍니다.
export function readCsv(
  file: string,
  requiredColumns: (header: string[]) => string[],
): AsyncIterable<Record<string, string>> {
  return createReadStream(file).pipe(
    parse({
      bom: true,
      columns: (header: string[]) => {
        const missing = requiredColumns(header).filter((column) => !header.includes(column));
        if (missing.length > 0) {
          throw new Error(`${file}에 필요한 열이 없습니다: ${missing.join(", ")}. UTF-8로 저장된 파일인지 확인하세요.`);
        }
        return header;
      },
    }),
  );
}
