import { useState } from "react";
import { stars, type Summary } from "@/lib/mock/selectors";
import { useData } from "./MockProvider";
import MockDialog from "./MockDialog";
import MockPlaceForm from "./MockPlaceForm";
import More from "./MockMoreMenu";
export function Actions({
  item,
  deleted
}: {
  item: Summary;
  deleted?: () => void;
}) {
  const {
    update
  } = useData();
  const [mode, set] = useState("");
  const {
    place,
    visits
  } = item;
  const close = () => set("");
  return <><More label="음식점" edit={() => set("edit")} remove={() => set("delete")} />
 {mode === "edit" && <MockPlaceForm place={place} close={close} />}
 {mode === "delete" && <MockDialog title={place.name + "을(를) 삭제하시겠습니까?"} close={close}>
 <p>메모 {visits.length}개와 연결된 사진 및 평점도 삭제됩니다.</p>
 <button className="primary" onClick={() => {
        if (update(d => {
          d.places = d.places.filter(p => p.id !== place.id);
          for (const v of visits) {
            delete d.ratingsByVisit[v.id];
            delete d.photosByVisit?.[v.id];
          }
          delete d.visitsByPlace[place.id];
        })) deleted?.();
      }}>삭제</button></MockDialog>}</>;
}
export default function MockPlaceCard({
  item
}: {
  item: Summary;
}) {
  const {
    openPlace
  } = useData();
  const {
    place,
    average,
    visits
  } = item;
  return <article><div className="inline">
 <button className="plain name" onClick={() => openPlace(place.id)}>{place.name}</button>
 <Actions item={item} /></div>
 {place.category || "미분류"} · <strong>{stars(average)}</strong>
 <div><small>{visits.length}회 방문 · {visits.length ? "메모 작성 완료" : "메모 미작성"}</small></div>
 </article>;
}
