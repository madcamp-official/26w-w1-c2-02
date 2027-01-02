import Link from "next/link";
import { useState } from "react";
export function Password({
  repeat = false
}: {
  repeat?: boolean;
}) {
  const [visible, show] = useState(false);
  return <div><label htmlFor={repeat ? "repeat" : "pass"}>{repeat ? "비밀번호 재입력" : "비밀번호"} *</label>
 <div className="inline"><input id={repeat ? "repeat" : "pass"} autoComplete="new-password" required type={visible ? "text" : "password"} />
 <button type="button" onClick={() => show(!visible)}>{visible ? "숨김" : "보기"}</button></div></div>;
}
export default function Account({
  title,
  children
}: {
  title: string;
  children: React.ReactNode;
}) {
  return <section className="account"><Link href="/mock/intro">← 또갈지도</Link>
 <h1>{title}</h1><p className="notice">체험용 화면입니다. 실제 이메일이나 비밀번호를 입력하지 마세요.</p>
 {children}</section>;
}
