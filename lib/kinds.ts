// 업종(음식 종류)과 세부 분류. value와 subs는 식당 목록(restaurants)의 category, subcategory와 같은 값입니다.
// "한식 (세부 미분류)"처럼 세부 분류를 모른다는 뜻의 값은 고를 필요가 없어 뺐습니다.
export const KINDS: { value: string; label: string; subs: string[] }[] = [
  {
    value: "한식",
    label: "한식",
    subs: [
      "백반/한정식",
      "국/탕/찌개류",
      "국수/칼국수",
      "냉면/밀면",
      "돼지고기 구이/찜",
      "소고기 구이/찜",
      "닭/오리고기 구이/찜",
      "곱창 전골/구이",
      "족발/보쌈",
      "횟집",
      "해산물 구이/찜",
      "복 요리 전문",
      "전/부침개",
      "기타 한식 음식점",
    ],
  },
  { value: "중식", label: "중식", subs: ["중국집", "마라탕/훠궈"] },
  { value: "일식", label: "일식", subs: ["일식 회/초밥", "일식 면 요리", "일식 카레/돈가스/덮밥", "기타 일식 음식점"] },
  { value: "서양식", label: "서양식", subs: ["파스타/스테이크", "경양식", "패밀리레스토랑", "기타 서양식 음식점"] },
  { value: "동남아시아", label: "동남아시아", subs: ["베트남식 전문", "기타 동남아식 전문"] },
  {
    value: "기타 간이",
    label: "치킨·분식·간식",
    subs: [
      "치킨",
      "김밥/만두/분식",
      "피자",
      "버거",
      "토스트/샌드위치/샐러드",
      "패스트푸드",
      "빵/도넛",
      "떡/한과",
      "아이스크림/빙수",
      "그 외 기타 간이 음식점",
    ],
  },
  { value: "비알코올", label: "카페·음료", subs: ["카페"] },
  { value: "주점", label: "주점", subs: ["요리 주점", "생맥주 전문", "호프"] },
  { value: "구내식당·뷔페", label: "구내식당·뷔페", subs: ["뷔페"] },
  { value: "기타", label: "기타", subs: ["외국 음식", "기타"] },
];

export const findKind = (value: string) => KINDS.find((kind) => kind.value === value);

// 화면에 보여 줄 이름. 모르는 값은 그대로 보여 줍니다.
export const kindLabel = (value: string) => findKind(value)?.label ?? value;
