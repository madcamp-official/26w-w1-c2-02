import type { MockData } from "./types";

const rows: [string, string, string | null, number | null, number | null][] = [
  ["온기식당", "한식", "대전 유성구 궁동", 36.362, 127.35],
  ["소담라멘", "일식", "서울 마포구 연남동", 37.562, 126.923],
  ["오후의 빵집", "베이커리", "충남 천안시 동남구", 36.788, 127.153],
  ["우리동네 분식", "분식", null, null, null],
  ["모래빛 커피", "카페", "강원 강릉시", 37.77, 128.94],
  ["항구면옥", "한식", "부산 영도구", 35.09, 129.06],
  ["홍등반점", "중식", "인천 중구", 37.47, 126.62],
  ["숲길 파스타", "양식", "경기 수원시", 37.27, 127.02],
  ["귤밭 부엌", "한식", "제주 서귀포시", 33.25, 126.56],
  ["초록 접시", "샐러드", "광주 동구", 35.15, 126.92],
  ["한옥길 손만두와 들깨칼국수 본점", "한식", "전북 전주시", 35.81, 127.15],
  ["모래빛 커피 대전점", "카페", "대전 서구", 36.35, 127.38],
  ["달밤초밥", "일식", "대구 중구", 35.87, 128.6],
  ["나루 쌀국수", "베트남식", "서울 성동구", 37.54, 127.05],
  ["바다마을 횟집", "해산물", "경북 포항시", 36.04, 129.38],
  ["산책길 피자", "양식", "충북 청주시", 36.64, 127.49],
  ["돌담 국밥", "한식", "울산 남구", 35.54, 129.32],
  ["단풍 찻집", "카페", "전남 순천시", 34.95, 127.49],
  ["별빛 훠궈", "중식", "세종 나성동", 36.48, 127.26],
  ["골목 떡볶이", "분식", null, null, null],
];

export function initialData(): MockData {
  const data: MockData = {
    places: rows.map(([name, category, address, lat, lng], i) =>
      ({ id: i + 1, name, category, address, lat, lng, mapUrl: null })),
    criteria: ["맛", "가성비", "분위기", "친절도"].map((name, i) =>
      ({ id: i + 1, name, isActive: true })),
    visitsByPlace: {},
    ratingsByVisit: {},
    nextId: 101,
  };

  const notes = [
    "또 가자!",
    "점심엔 줄이 길었다. 다음에는 조금 늦게 와야겠다.",
    "창가에 앉으면 골목이 한눈에 보인다. 친구와 천천히 이야기하기 좋았고 직원분이 메뉴도 자세히 설명해 주셨다.\n다음에는 부모님도 모시고 오고 싶다. 주말에는 예약이 필요하다고 하니 미리 전화해 볼 것.",
    "혼자 들르기 편했다.",
    "지난번보다 사람이 많아서 조금 시끄러웠다.",
  ];
  for (const { id } of data.places) {
    const count = [3, 1, 0, 1, 2][(id - 1) % 5];
    data.visitsByPlace[id] = Array.from({ length: count }, (_, n) => {
      const visitId = data.nextId++;
      data.ratingsByVisit[visitId] = data.criteria.map(({ id: key, name }) => ({
        criterionId: key,
        criterionName: name,
        score: id === 1 && n === 0 && key === 4 ? 0
          : (id + n + key) % 6 === 0 ? null : (25 + (id * 7 + n * 5 + key * 3) % 26) / 10,
      }));
      return {
        id: visitId,
        visited_on: new Date(Date.UTC(2026, 11, 31 - id - n * 43)).toISOString().slice(0, 10),
        memo: id === 4 ? "" : notes[(id + n) % notes.length],
      };
    });
  }
  return data;
}

export const sampleShare = {name:"햇살 우동",category:"일식",address:"대전 유성구 대학로 12",lat:36.36,lng:127.35,mapUrl:null};
