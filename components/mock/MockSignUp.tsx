"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Account, { Password } from "./MockAccountLayout";
import { useData } from "./MockProvider";
export default function SignUp() {
  const [stage, set] = useState(0);
  const {
    rename
  } = useData();
  const router = useRouter();
  return <Account title="회원가입">
 <form autoComplete="off" onSubmit={e => {
      e.preventDefault();
      const field = (id: string) => (e.currentTarget.elements.namedItem(id) as HTMLInputElement).value;
      if (!field("nick").trim()) return alert("닉네임을 입력해 주세요.");
      if (stage !== 2) return alert("가상 이메일 인증을 완료해 주세요.");
      if (field("pass") !== field("repeat")) return alert("비밀번호가 일치하지 않습니다.");
      rename(field("nick").trim());
      router.push("/mock/login");
    }}>
 <label>닉네임 *<input id="nick" required maxLength={24} /></label>
 <label htmlFor="email">이메일 *</label>
 <div className="inline"><input id="email" type="email" required placeholder="test@example.com" onChange={() => set(0)} />
 <button type="button" onClick={e => {
          const email = e.currentTarget.form!.elements.namedItem("email") as HTMLInputElement;
          if (email.reportValidity()) set(1);
        }}>인증</button></div>
 {stage === 1 && <><label htmlFor="code">가상 인증번호 123456 · 메일 발송 없음</label>
 <div className="inline"><input id="code" inputMode="numeric" maxLength={6} />
 <button type="button" onClick={e => {
            const code = e.currentTarget.form!.elements.namedItem("code") as HTMLInputElement;
            if (code.value === "123456") set(2);else alert("테스트 번호 123456을 입력해 주세요.");
          }}>확인</button></div></>}
 {stage === 2 && <p role="status">가상 인증 완료</p>}
 <Password /><Password repeat />
 <label className="check"><input type="checkbox" required />[필수] 이용약관 동의</label>
 <label className="check"><input type="checkbox" required />[필수] 개인정보 처리 동의</label>
 <label className="check"><input type="checkbox" />[선택] 위치 정보 이용 동의</label>
 <small>동의하지 않으면 거리 기반 추천이 제한될 수 있어요.</small>
 <button className="primary">가입하기</button>
 </form><Link href="/mock/login">이미 계정이 있나요? 로그인</Link></Account>;
}
