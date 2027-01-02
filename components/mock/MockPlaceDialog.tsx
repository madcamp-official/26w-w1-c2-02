import { useData } from "./MockProvider";
import MockDialog from "./MockDialog";
import MockPlaceDetail from "./MockPlaceDetail";
export default function PlaceDialog({
  id,
  close
}: {
  id: number;
  close: () => void;
}) {
  const {
    data
  } = useData();
  const place = data.places.find(p => p.id === id);
  return <MockDialog title={place?.name ?? "음식점 없음"} close={close}>
 <MockPlaceDetail placeId={id} close={close} /></MockDialog>;
}
