import { useState } from "react";
import MockDialog from "./MockDialog";
export default function More({
  label,
  edit,
  remove
}: {
  label: string;
  edit: () => void;
  remove: () => void;
}) {
  const [open, set] = useState(false);
  return <><button className="plain more" aria-label={label + " 더보기"} onClick={() => set(true)}>⋯</button>
 {open && <MockDialog title={label + " 관리"} close={() => set(false)}>
 <button className="wide" onClick={() => {
        set(false);
        edit();
      }}>{label} 수정</button>
 <button className="wide" onClick={() => {
        set(false);
        remove();
      }}>{label} 삭제</button></MockDialog>}</>;
}
