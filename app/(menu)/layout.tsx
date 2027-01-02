import type { ReactNode } from "react";
import TopMenu from "@/components/TopMenu";

// 로그인한 뒤 보는 모든 화면. 메뉴를 눌러도 상단 메뉴는 그대로 있고 아래 내용만 바뀝니다.
export default function MenuLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <TopMenu />
      {children}
    </>
  );
}
