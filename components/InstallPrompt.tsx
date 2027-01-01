"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

// 휴대폰 브라우저로 접속했을 때만 앱 설치를 안내합니다. 이미 설치한 앱에서는 보이지 않습니다.
export default function InstallPrompt() {
  const [device, setDevice] = useState<"android" | "ios" | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    if (/android/i.test(navigator.userAgent)) setDevice("android");
    else if (/iphone|ipad/i.test(navigator.userAgent)) setDevice("ios");

    const onReady = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    const onInstalled = () => setDevice(null);
    window.addEventListener("beforeinstallprompt", onReady);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onReady);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    await installEvent?.prompt();
    setInstallEvent(null); // 설치 창은 한 번만 띄울 수 있습니다.
  }

  if (device === null) return null;
  return (
    <aside>
      {device === "ios" && <p>앱으로 쓰려면 공유 버튼을 누르고 &quot;홈 화면에 추가&quot;를 선택하세요.</p>}
      {device === "android" &&
        (installEvent ? (
          <button type="button" onClick={install}>
            앱 설치
          </button>
        ) : (
          <p>앱으로 쓰려면 브라우저 메뉴에서 &quot;홈 화면에 추가&quot;를 선택하세요.</p>
        ))}
    </aside>
  );
}
