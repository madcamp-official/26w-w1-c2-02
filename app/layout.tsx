import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "맛집 기록" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
