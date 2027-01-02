"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useData } from "./MockProvider";
import MockCriteriaManager from "./MockCriteriaManager";
import MockDialog from "./MockDialog";
export default function MockMyPage() {
  const {
    nickname,
    rename,
    reset
  } = useData();
  const router = useRouter();
  const [action, set] = useState("");
  const [done, finish] = useState("");
  const option = (name: string) => <button className="setting" onClick={() => {
    finish("");
    set(name);
  }}>{name} <span>›</span></button>;
  return <section className="settings"><h1>마이페이지</h1>
 <strong>{nickname}님</strong><p>mock@example.com · 테스트 계정</p>
 <h2>계정 관리</h2>{option("닉네임 변경")}{option("비밀번호 변경")}
 <h2>개인 설정</h2>{option("나의 평가 기준")}
 <details><summary>위치 권한 설정</summary>추천에서 거리 고려를 선택할 때만 위치를 요청합니다. 권한을 바꾸려면 브라우저 주소창의 사이트 정보에서 위치 권한을 확인하세요.</details>
 <h2>서비스 정보</h2>
 <details><summary>앱 설치 안내</summary>안드로이드 Chrome에서 서비스 주소를 열고 메뉴에서 홈 화면에 추가 또는 앱 설치를 선택하세요.</details>
 <details><summary>서비스 정책</summary>테스트 메모와 사진은 이 브라우저에만 저장됩니다. 추천에 사용한 위치는 저장하지 않습니다.</details>
 {option("로그아웃")}{option("회원탈퇴")}
 <p role="status">{done}</p>
 <details><summary>개발용 설정</summary><button onClick={reset}>Mock 데이터 초기화</button></details>
 {action && <MockDialog title={action} close={() => set("")}>
 {action === "나의 평가 기준" ? <MockCriteriaManager /> : action === "닉네임 변경" ? <form onSubmit={e => {
        e.preventDefault();
        const name = String(new FormData(e.currentTarget).get("nick")).trim();
        if (name) {
          rename(name);
          set("");
        }
      }}><label>임시 닉네임<input required name="nick" maxLength={24} defaultValue={nickname} /></label>
 <button className="primary">저장</button></form> : <>
 <p>체험용 {action}을 진행할까요? 실제 계정과 메모는 변경되지 않습니다.</p>
 <button className="primary" onClick={() => {
          if (action === "로그아웃") {
            rename("맛집탐험가");
            router.push("/mock/intro");
          } else finish(action + " 테스트 완료 · 실제 변경 없음");
          set("");
        }}>확인</button></>}
 </MockDialog>}</section>;
}
