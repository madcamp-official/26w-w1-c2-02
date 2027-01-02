"use client";

import "@/lib/install-prompt";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MENU } from "@/lib/menu";
import styles from "./TopMenu.module.css";

export default function TopMenu() {
  const pathname = usePathname();
  // 식당 상세와 공유 화면처럼 다른 메뉴에 속하지 않는 화면은 메모로 봅니다.
  const current = MENU.slice(1).find(({ href }) => pathname.startsWith(href)) ?? MENU[0];

  return (
    <nav className={styles.menu} aria-label="메뉴">
      {MENU.map((item) => (
        <Link key={item.href} href={item.href} aria-current={item === current ? "page" : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
