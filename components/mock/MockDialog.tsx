import { useData } from "./MockProvider";
import { useEffect, useRef } from "react";
export default function MockDialog({
  title,
  close,
  children
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const {
    error
  } = useData();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={event => {
    event.stopPropagation();
    close();
  }}>
 <div className="row sheetTitle"><h2>{title}</h2><button onClick={close}>{title.includes("삭제하시겠습니까") ? "취소" : "닫기"}</button></div>{children}{error && <p role="alert">{error}</p>}</dialog>;
}
