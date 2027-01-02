// 공공데이터와 카카오맵은 같은 가게도 표기가 달라서, 비교용 값으로 바꿔 놓고 비교합니다.

const OLD_PROVINCES: Record<string, string> = {
  충청북도: "충북",
  충청남도: "충남",
  전라북도: "전북",
  전라남도: "전남",
  경상북도: "경북",
  경상남도: "경남",
};

const onlyText = (value: string) => value.replace(/[^\p{L}\p{N}-]/gu, "");

// "스타벅스 강남점" → "스타벅스강남점"
export function nameKey(name: string): string {
  return onlyText(name.normalize("NFC").toLowerCase()).replaceAll("-", "");
}

// "대전광역시 유성구 대학로 99 (궁동)" → "대전유성구대학로99"
// 건물번호나 지번이 없으면 주소로 보지 않고 null을 돌려줍니다.
export function addressKey(address: string): string | null {
  const words = address
    .normalize("NFC")
    .replace(/\(.*?\)/g, " ")
    .replaceAll(",", " ")
    .trim()
    .split(/\s+/);

  const end = words.findIndex(
    (word, i) => i > 0 && /^산?\d+(-\d+)?(번지)?$/.test(word) && /(로|길|동|가|리|읍|면)$/.test(words[i - 1]),
  );
  if (end === -1) return null;

  const [province, ...rest] = words.slice(0, end + 1);
  const shortProvince =
    OLD_PROVINCES[province] ?? province.replace(/(특별자치시|특별자치도|특별시|광역시)$/, "").replace(/^(경기|강원|제주)도$/, "$1");
  return onlyText([shortProvince, ...rest].join("").replace(/번지$/, ""));
}

// 같은 이름이거나, 한쪽에만 지점명이 붙은 경우("스타벅스"와 "스타벅스 강남점")
export function isSameName(a: string, b: string): boolean {
  const [short, long] = [nameKey(a), nameKey(b)].sort((x, y) => x.length - y.length);
  if (short.length === 0) return false;
  return short === long || (short.length >= 2 && long.startsWith(short) && long.endsWith("점"));
}
