import type { Metadata } from "next";
import type { ReactNode } from "react";
import InstallPrompt from "@/components/InstallPrompt";

export const metadata: Metadata = { title: "맛집 기록" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <InstallPrompt />
        {children}
      </body>
    </html>
  );
}
