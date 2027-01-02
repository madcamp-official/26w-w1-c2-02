import { addressKey } from "./normalize.ts";

export type KakaoShare = {
  url: string;
  kakaoPlaceId: string | null;
  name: string | null;
  address: string | null;
};

// 사용자에게 그대로 보여 줄 수 있는 오류
export class ShareError extends Error {}

const SHORT_HOSTS = ["kko.to", "kko.kakao.com"];
const MAP_HOSTS = ["map.kakao.com", "m.map.kakao.com", "place.map.kakao.com", "applink.map.kakao.com"];

// 카카오맵 주소만 통과시킵니다. 서버가 아무 주소나 열거나, 위험한 링크를 저장하지 않게 합니다.
export function parseKakaoUrl(value: string): URL | null {
  const url = URL.parse(value);
  if (!url || !["http:", "https:"].includes(url.protocol)) return null;
  if (![...SHORT_HOSTS, ...MAP_HOSTS].includes(url.hostname)) return null;
  url.protocol = "https:";
  return url;
}

// 카카오맵 주소에서 장소 ID를 꺼냅니다. 주소·검색어·길찾기 링크에는 ID가 없습니다.
export function getPlaceId(url: URL): string | null {
  const id =
    url.hostname === "applink.map.kakao.com"
      ? url.pathname === "/place" && url.searchParams.get("id")
      : url.hostname === "place.map.kakao.com"
        ? url.pathname.split("/")[1]
        : (url.searchParams.get("itemId") ?? url.pathname.match(/^\/(?:place|link\/map)\/(\d+)$/)?.[1]);
  return id && /^\d{1,20}$/.test(id) ? id : null;
}

// 주소가 시작되는 곳. "대전 유성구", "대전광역시 유성구", "충남 공주시", "세종특별자치시 한누리대로"
const ADDRESS_START =
  /(?<=^|\s)(?:(?:서울|부산|대구|인천|광주|대전|울산|경기|강원|충북|충남|전북|전남|경북|경남|제주|충청[남북]|전라[남북]|경상[남북])(?:특별시|광역시|특별자치도|도)?\s+\S+[시군구]|세종(?:특별자치시|시)?\s+\S+[로길동리읍면])(?=\s|$)/;

// 공유된 글에서 링크를 뺀 나머지를 이름과 주소로 나눕니다.
// 안드로이드(삼성)는 이름, 주소, 링크를, 아이폰은 이름과 링크만 줍니다. 줄바꿈 없이 한 줄로 붙어 오기도 합니다.
export function parseShareText(text: string): Pick<KakaoShare, "name" | "address"> {
  const lines = text
    .replace(/https?:\/\/\S+/g, "\n")
    .replace(/\[?카카오맵\]?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  // 건물번호가 있는 줄을 먼저 찾고, 없으면 둘째 줄부터 지역 이름으로 시작하는 줄을 주소로 봅니다.
  const addressLine =
    lines.find((line) => addressKey(line)) ?? lines.slice(1).find((line) => line.search(ADDRESS_START) === 0) ?? null;
  const name = lines.find((line) => line !== addressLine && !addressKey(line)) ?? null;
  if (!addressLine) return { name, address: null };

  const start = Math.max(addressLine.search(ADDRESS_START), 0);
  return { name: name ?? (addressLine.slice(0, start).trim() || null), address: addressLine.slice(start) };
}

// 단축 링크가 처음 이동하는 주소를 가져옵니다. 그 뒤로는 따라가지 않습니다.
async function resolveShortUrl(url: URL): Promise<URL> {
  let location: string | null;
  try {
    const response = await fetch(url, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    location = response.headers.get("location");
  } catch {
    throw new ShareError("카카오맵 링크를 여는 데 실패했습니다. 잠시 후 다시 시도해 주세요.");
  }
  const target = location ? parseKakaoUrl(location) : null;
  if (!target || !MAP_HOSTS.includes(target.hostname)) {
    throw new ShareError("카카오맵 장소 링크가 아니거나 만료된 링크입니다.");
  }
  return target;
}

export async function readShare(text: string): Promise<KakaoShare> {
  const url = (text.match(/https?:\/\/\S+/g) ?? []).map(parseKakaoUrl).find((found) => found !== null);
  if (!url) throw new ShareError("카카오맵 공유 링크를 찾지 못했습니다.");

  const target = SHORT_HOSTS.includes(url.hostname) ? await resolveShortUrl(url) : url;
  const fromText = parseShareText(text);
  const fromUrl = parseShareText(target.searchParams.get("q") ?? "");
  return {
    url: url.href,
    kakaoPlaceId: getPlaceId(target),
    name: fromText.name ?? fromUrl.name,
    address: fromText.address ?? fromUrl.address,
  };
}
