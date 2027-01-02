import type { Place, Visit } from "./places";

// 화면이 사용하는 조회 결과. 실제 API 응답도 같은 형태로 전달할 수 있습니다.
export interface PlaceDataSource {
  places: Place[];
  visitsByPlace: Record<number, Visit[]>;
}
