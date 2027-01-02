// 브라우저에서 현재 위치를 받습니다. 휴대폰은 GPS와 통신망으로, 컴퓨터는 주변 와이파이나 인터넷 주소로 위치를 찾습니다.
// 받은 위치는 이 기기에서만 쓰고 서버로 보내지 않습니다.

export type MyLocation = { lat: number; lng: number; accuracy: number }; // accuracy는 오차 반경(m)

const TIMEOUT = 10_000;
const REUSE_TIME = 5 * 60_000; // 5분 안에 받은 위치가 있으면 다시 찾지 않습니다.
const ROUGH = 1000; // 오차가 이보다 크면(m) 가까운 식당을 가려내기 어렵습니다.

// 실패하면 화면에 보여 줄 문장을 오류로 던집니다.
export function getLocation(): Promise<MyLocation> {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext) return reject(new Error("위치는 https 주소로 접속해야 받을 수 있습니다."));
    if (!navigator.geolocation) return reject(new Error("이 브라우저에서는 위치를 받을 수 없습니다."));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
      ({ code }) => reject(new Error(failMessage(code))),
      { timeout: TIMEOUT, maximumAge: REUSE_TIME },
    );
  });
}

// code는 GeolocationPositionError의 값입니다. 1은 권한 없음, 2는 위치를 찾지 못함, 3은 시간 초과입니다.
export function failMessage(code: number): string {
  if (code === 1) return "위치 권한이 막혀 있습니다. 브라우저의 사이트 설정과 기기의 위치 서비스에서 허용해 주세요.";
  if (code === 3) return "위치를 찾는 데 너무 오래 걸립니다. 잠시 후 다시 시도해 주세요.";
  return "현재 위치를 찾지 못했습니다. 기기의 위치 서비스와 와이파이가 켜져 있는지 확인해 주세요.";
}

const EARTH_RADIUS = 6_371_000;

// 두 좌표 사이의 직선거리(m)
export function distanceBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRadian = (degree: number) => (degree * Math.PI) / 180;
  const h =
    Math.sin(toRadian(b.lat - a.lat) / 2) ** 2 +
    Math.cos(toRadian(a.lat)) * Math.cos(toRadian(b.lat)) * Math.sin(toRadian(b.lng - a.lng) / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(h));
}

// 1km가 넘으면 0.1km 단위로 올립니다. 반올림하면 1.04km가 "1.0km"로 보여, 1.0km 이하에서 빠진 이유를 알 수 없습니다.
export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)}m` : `${(Math.ceil(meters / 100) / 10).toFixed(1)}km`;
}

export function describeLocation({ accuracy }: MyLocation): string {
  const range = accuracy < 1000 ? `${Math.ceil(accuracy)}m` : `${(accuracy / 1000).toFixed(1)}km`;
  return accuracy <= ROUGH
    ? `현재 위치를 확인했습니다. (오차 약 ${range})`
    : `현재 위치를 대략만 확인했습니다. (오차 약 ${range}) 컴퓨터에서는 와이파이를 켜면 더 정확해집니다.`;
}
