"use client";

import Link from "next/link";
import { useData } from "./MockProvider";
export default function Welcome() {
  const {
    nickname
  } = useData();
  return <section className="entry"><strong>또갈지도</strong>
 <h1>{nickname}님,<br />또갈지도에 온 걸 환영해요!</h1>
 <p>다시 가고 싶은 음식점부터 저장해 보세요.</p>
 <footer><Link className="primary" href="/mock">시작하기</Link></footer></section>;
}
