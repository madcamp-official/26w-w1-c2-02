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

// 공유된 글에서 링크를 뺀 나머지 줄을 이름과 주소로 나눕니다.
export function parseShareText(text: string): Pick<KakaoShare, "name" | "address"> {
  const lines = text
    .replace(/https?:\/\/\S+/g, "\n")
    .replace(/\[?카카오맵\]?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const address = lines.find((line) => addressKey(line)) ?? null;
  return { name: lines.find((line) => line !== address && !addressKey(line)) ?? null, address };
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
