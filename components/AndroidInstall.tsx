"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getInstallEvent, setInstallEvent, subscribe } from "@/lib/install-prompt";


// 안드로이드에서만 보입니다. 설치하면 카카오맵의 공유 메뉴에 나타나, 링크를 복사하지 않아도 됩니다.
export default function AndroidInstall() {
  const [status, setStatus] = useState<"hidden" | "browser" | "installed">("hidden");
  const installEvent = useSyncExternalStore(subscribe, getInstallEvent, () => null);

  useEffect(() => {
    if (!/android/i.test(navigator.userAgent)) return;
    setStatus(window.matchMedia("(display-mode: standalone)").matches ? "installed" : "browser");

    // Chrome은 사용자가 페이지를 누르고 30초쯤 머문 뒤에야 이 이벤트를 보냅니다. 그 전에는 메뉴로 안내합니다.
    const onInstalled = () => setStatus("installed");
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);
  
  async function install() {
    await installEvent?.prompt();
    setInstallEvent(null); // 설치 창은 한 번만 띄울 수 있습니다.
  }

  if (status === "hidden" || (status === "browser" && !installEvent)) return null;
  return (
    <aside>
      <h3>링크 복사 없이 저장하기</h3>
          {status === "installed" ? (
        <p>카카오맵에서 공유하기를 누르고 &quot;맛집 기록&quot;을 고르면 바로 저장됩니다.</p>
      ) : (
        <>
          <p>앱을 설치하면 카카오맵의 공유 메뉴에서 바로 저장할 수 있습니다.</p>
          <button type="button" onClick={install}>
            앱 설치
          </button>
        </>
      )}
    </aside>
  );
}
