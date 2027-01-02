import { isKind } from "./kinds.ts";

// 직접 등록한 식당. link는 카카오맵 링크(또는 공유한 글)이고, 이름만 꼭 있어야 합니다.
export type ManualPlace = { name: string; category: string | null; address: string | null; link: string | null };

const MAX_NAME = 100;
const MAX_ADDRESS = 200;
const MAX_LINK = 2000;

// 요청으로 받은 값을 확인합니다. 잘못된 값이면 화면에 보여 줄 문장을 error로 돌려줍니다.
export function parseManualPlace(body: Record<string, unknown>): ManualPlace | { error: string } {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const [name, category, address, link] = [body.name, body.category, body.address, body.link].map(text);
  if (!name) return { error: "식당 이름을 입력해 주세요." };
  if (name.length > MAX_NAME) return { error: `식당 이름은 ${MAX_NAME}자까지 쓸 수 있습니다.` };
  if (category && !isKind(category)) return { error: "업종을 목록에서 골라 주세요." };
  if (address.length > MAX_ADDRESS) return { error: `주소는 ${MAX_ADDRESS}자까지 쓸 수 있습니다.` };
  if (link.length > MAX_LINK) return { error: "카카오맵 링크가 너무 깁니다." };
  return { name, category: category || null, address: address || null, link: link || null };
}
