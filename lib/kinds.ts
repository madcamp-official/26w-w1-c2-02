// 업종(음식 종류). value는 식당 목록(restaurants.category)에 있는 값과 같아야 통계에서 함께 묶입니다.
export const KINDS: { value: string; label: string; hint?: string }[] = [
  { value: "한식", label: "한식" },
  { value: "중식", label: "중식" },
  { value: "일식", label: "일식" },
  { value: "서양식", label: "서양식" },
  { value: "동남아시아", label: "동남아시아" },
  { value: "기타 외국식", label: "기타 외국식" },
  { value: "기타 간이", label: "기타 간이", hint: "분식, 빵, 패스트푸드 등" },
  { value: "비알코올", label: "카페·음료" },
  { value: "주점", label: "주점" },
];

export const isKind = (value: string) => KINDS.some((kind) => kind.value === value);

// 화면에 보여 줄 이름. 모르는 값은 그대로 보여 줍니다.
export const kindLabel = (value: string) => KINDS.find((kind) => kind.value === value)?.label ?? value;
