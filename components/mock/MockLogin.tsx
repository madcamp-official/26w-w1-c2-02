"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Account, { Password } from "./MockAccountLayout";
import MockDialog from "./MockDialog";
export default function Login() {
  const router = useRouter();
  const [help, set] = useState(false);
  return <Account title="로그인">
 <form autoComplete="off" onSubmit={e => {
      e.preventDefault();
      router.push("/mock/welcome");
    }}>
 <label>이메일<input type="email" required placeholder="test@example.com" /></label>
 <Password />
 <button type="button" className="plain" onClick={() => set(true)}>비밀번호 찾기</button>
 <button className="primary">로그인</button></form>
 <Link href="/mock/signup">처음인가요? 회원가입</Link>
 {help && <MockDialog title="비밀번호 찾기" close={() => set(false)}>가입한 이메일로 비밀번호를 재설정하는 단계입니다. 체험 화면에서는 메일을 보내지 않습니다.</MockDialog>}
 </Account>;
}
