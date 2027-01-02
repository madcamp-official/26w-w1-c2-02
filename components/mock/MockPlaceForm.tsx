import type { Place } from "@/lib/places";
import { sampleShare } from "@/lib/mock/data";
import MockDialog from "./MockDialog";
import MockMemoForm, { writeMemo } from "./MockMemoForm";
import { useData } from "./MockProvider";
const normalize = (s: string | null) => s?.replace(/\s/g, "").toLowerCase() || "";
export default function MockPlaceForm({
  place,
  shared,
  close
}: {
  place?: Place;
  shared?: boolean;
  close: () => void;
}) {
  const {
    data,
    update
  } = useData();
  const {
    openPlace
  } = useData();
  const source = place ?? (shared ? sampleShare : null);
  return <MockDialog title={place ? "음식점 수정" : shared ? "개발용 · 공유 등록 테스트" : "음식점 등록"} close={close}>
 <MockMemoForm infoOnly={!!place} save={(f, entry) => {
      const read = (key: string) => String(f.get(key) ?? "").trim();
      const name = read("name"),
        address = read("address") || null,
        category = read("category") || null;
      if (!name) return alert("이름을 입력해 주세요.");
      const matches = data.places.filter(p => p.id !== place?.id && normalize(p.name) === normalize(name));
      let match = matches.find(p => normalize(p.address) === normalize(address));
      if (!match && !place) match = matches.find(p => (!address || !p.address) && confirm(p.name + " · " + (p.address || "주소 없음") + "과 같은 음식점인가요?"));
      if (match && place) return alert("이미 등록한 음식점입니다.");
      if (match && !entry) {
        if (confirm("이미 등록한 음식점입니다. 지난 메모를 볼까요?")) {
          close();
          openPlace(match.id);
        }
        return;
      }
      if (match && !confirm(match.name + "에 새 메모를 추가할까요?")) return;
      let id = place?.id ?? match?.id;
      if (update(d => {
        if (!id) {
          id = d.nextId++;
          d.visitsByPlace[id] = [];
        }
        if (!match) {
          const coords = address === source?.address ? source : null;
          const item = {
            name,
            address,
            category,
            id,
            lat: coords?.lat ?? null,
            lng: coords?.lng ?? null,
            mapUrl: read("mapUrl") || null
          };
          if (place) d.places = d.places.map(p => p.id === id ? item : p);else d.places.unshift(item);
        }
        if (entry) writeMemo(d, id, entry);
      })) {
        close();
        if (!place && id) openPlace(id);
      }
    }}>
 <label>음식점 이름 *<input required name="name" defaultValue={source?.name} /></label>
 <label>음식 종류<input name="category" defaultValue={source?.category ?? ""} /></label>
 <label>주소<input name="address" defaultValue={source?.address ?? ""} /></label>
 <label>카카오맵 링크 (선택)<input type="url" name="mapUrl" defaultValue={source?.mapUrl ?? ""} /></label></MockMemoForm></MockDialog>;
}
