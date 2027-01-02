import { findKind } from "./kinds.ts";

// 등록 창과 수정 창에 적은 내용. link는 카카오맵 링크(또는 공유한 글)입니다.
export type PlaceInput = {
  name: string | null;
  category: string | null;
  subcategory: string | null;
  address: string | null;
  link: string | null;
};
// 식당 목록(restaurants)에 있는 원래 값
export type Original = { name: string; category: string | null; subcategory: string | null };
export type CustomValues = {
  custom_name: string | null;
  custom_category: string | null;
  custom_subcategory: string | null;
  custom_address: string | null;
};

const MAX_NAME = 100;
const MAX_ADDRESS = 200;
const MAX_LINK = 2000;

export const NAME_REQUIRED = "식당 이름을 입력해 주세요.";

// 요청으로 받은 값을 확인합니다. 빈칸은 null이 되고, 잘못된 값이면 화면에 보여 줄 문장을 error로 돌려줍니다.
export function parsePlaceInput(body: Record<string, unknown>): PlaceInput | { error: string } {
  const text = (value: unknown) => (typeof value === "string" && value.trim()) || null;
  const input = {
    name: text(body.name),
    category: text(body.category),
    subcategory: text(body.subcategory),
    address: text(body.address),
    link: text(body.link),
  };
  const { name, category, subcategory, address, link } = input;
  if (name && name.length > MAX_NAME) return { error: `식당 이름은 ${MAX_NAME}자까지 쓸 수 있습니다.` };
  if (category && !findKind(category)) return { error: "업종을 목록에서 골라 주세요." };
  if (subcategory && !(category && findKind(category)?.subs.includes(subcategory))) {
    return { error: "세부 분류를 목록에서 골라 주세요." };
  }
  if (address && address.length > MAX_ADDRESS) return { error: `주소는 ${MAX_ADDRESS}자까지 쓸 수 있습니다.` };
  if (link && link.length > MAX_LINK) return { error: "카카오맵 링크가 너무 깁니다." };
  return input;
}

// places에 저장할 값. 식당 목록에 있는 가게(original)는 원래 값과 다른 것만 남겨, 나머지는 목록이 바뀔 때 함께 바뀌게 합니다.
// 그런 가게의 주소는 지도 위치와 어긋나지 않도록 고치지 않습니다.
export function toCustomValues(input: PlaceInput, original: Original | null): CustomValues {
  const { name, category, subcategory, address } = input;
  if (!original) {
    return { custom_name: name, custom_category: category, custom_subcategory: subcategory, custom_address: address };
  }
  const sameKind = category === original.category && subcategory === original.subcategory;
  return {
    custom_name: name === original.name ? null : name,
    custom_category: sameKind ? null : category,
    custom_subcategory: sameKind ? null : subcategory,
    custom_address: null,
  };
}
