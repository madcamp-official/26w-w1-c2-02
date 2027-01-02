import "./mock.css";
import MockProvider from "@/components/mock/MockProvider";
import MockNavigation from "@/components/mock/MockNavigation";
import { notFound } from "next/navigation";
import { mockEnabled } from "@/lib/mock/enabled";
export default function MockLayout({
  children
}: {
  children: React.ReactNode;
}) {
  if (!mockEnabled()) notFound();
  return <div className="mock mobile"><MockProvider><MockNavigation /><main>{children}</main></MockProvider></div>;
}

// Android Chrome에서 가상 키보드가 열리면 모달의 가용 높이도 줄어듭니다.
export const viewport: import("next").Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content"
};
