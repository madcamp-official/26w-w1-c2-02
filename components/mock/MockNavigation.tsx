"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import MockIcon from "./MockIcon";
export default function MockNavigation() {
  const path = usePathname();
  if (/^\/mock\/(intro|signup|login|welcome)\/?$/.test(path)) return null;
  return <header><strong>또갈지도</strong><small>개발용</small><nav aria-label="주요 메뉴">
 {["메모", "추천", "통계", "마이페이지"].map((name, i) => {
        const href = "/mock" + ["", "/recommend", "/statistics", "/mypage"][i];
        return <Link key={href} href={href} aria-current={path === href || !i && path.startsWith("/mock/places/") ? "page" : undefined}><MockIcon index={i} />{name}</Link>;
      })}</nav></header>;
}
