"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { describeLocation, getLocation, type MyLocation } from "@/lib/location";
import type { Consent } from "@/lib/profile";
import { patchJson } from "./post-json";
import styles from "./PlaceFormDialog.module.css";

const PURPOSE = "추천할 때 현재 위치를 씁니다. 위치는 이 기기에서만 쓰고, 서버로 보내거나 저장하지 않습니다.";

// 동의 여부를 계정에 저장합니다. 저장하는 동안에는 방금 고른 값을 보여 주고, 실패하면 원래 값으로 돌아갑니다.
function useConsent(saved: Consent) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [consent, setConsent] = useOptimistic(saved);
  const [message, setMessage] = useState("");

  function change(next: boolean) {
    startTransition(async () => {
      setConsent(next);
      setMessage("");
      try {
        await patchJson("/api/profile", { locationConsent: next });
        router.refresh();
      } catch (error) {
        setMessage((error as Error).message);
      }
    });
  }

  return { consent, busy, message, change };
}

type LocationResult = MyLocation | Error | null; // 아직 받는 중이거나 받지 않으면 null

// enabled인 동안 현재 위치를 받습니다. 처음이면 브라우저가 위치 권한을 한 번 더 묻습니다.
function useLocation(enabled: boolean) {
  const [result, setResult] = useState<LocationResult>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let isCurrent = true;
    const show = (next: LocationResult) => {
      if (isCurrent) setResult(next);
    };
    setResult(null);
    getLocation().then(show, show);
    return () => {
      isCurrent = false;
    };
  }, [enabled, attempt]);

  return { location: enabled ? result : null, retry: () => setAttempt(attempt + 1) };
}

const LocationContext = createContext<{ consent: Consent; location: LocationResult }>({ consent: null, location: null });

// LocationConsent 안에서 동의 여부와 현재 위치를 읽습니다.
export const useLocationState = () => useContext(LocationContext);

// 마이페이지의 동의 체크박스. 체크하면 바로 위치를 받아 잘 되는지 보여 줍니다.
export function LocationSetting({ saved }: { saved: Consent }) {
  const { consent, busy, message, change } = useConsent(saved);
  const [justAgreed, setJustAgreed] = useState(false);
  const isOn = consent === true && justAgreed;
  const { location, retry } = useLocation(isOn);

  return (
    <>
      <p>{PURPOSE}</p>
      <p>
        <label>
          <input
            type="checkbox"
            checked={consent === true}
            disabled={busy}
            onChange={(event) => {
              setJustAgreed(event.target.checked);
              change(event.target.checked);
            }}
          />{" "}
          위치 정보 수집에 동의합니다
        </label>
      </p>
      {message && <p role="alert">{message}</p>}
      {isOn && <LocationStatus location={location} onRetry={retry} />}
    </>
  );
}

// 추천 화면을 감쌉니다. 아직 답하지 않았으면 동의를 묻는 팝업을 띄우고, 동의했으면 현재 위치를 받아 안쪽 화면에 전합니다.
export function LocationConsent({ saved, children }: { saved: Consent; children: ReactNode }) {
  const { consent, busy, message, change } = useConsent(saved);
  const { location, retry } = useLocation(consent === true);
  return (
    <LocationContext value={{ consent, location }}>
      {consent === null && <ConsentDialog busy={busy} message={message} onAnswer={change} />}
      {consent && <LocationStatus location={location} onRetry={retry} />}
      {children}
    </LocationContext>
  );
}

type DialogProps = { busy: boolean; message: string; onAnswer: (consent: boolean) => void };

// 답하지 않고 닫으면(Esc, 뒤로 가기) 다음에 추천 화면을 열 때 다시 묻습니다.
function ConsentDialog({ busy, message, onAnswer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
  }, []);

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby={titleId}>
      <h2 id={titleId}>위치 정보 수집에 동의하시나요?</h2>
      <p>{PURPOSE}</p>
      <p>동의하지 않아도 추천을 받을 수 있고, 마이페이지에서 언제든 바꿀 수 있습니다.</p>
      {message && <p role="alert">{message}</p>}
      <div className={styles.buttons}>
        <button type="button" disabled={busy} onClick={() => onAnswer(false)}>
          동의 안 함
        </button>
        <button type="button" disabled={busy} onClick={() => onAnswer(true)}>
          동의
        </button>
      </div>
    </dialog>
  );
}

function LocationStatus({ location, onRetry }: { location: LocationResult; onRetry: () => void }) {
  if (!(location instanceof Error)) {
    return <p role="status">{location ? describeLocation(location) : "현재 위치를 확인하는 중입니다."}</p>;
  }
  return (
    <p role="status">
      {location.message}{" "}
      <button type="button" onClick={onRetry}>
        다시 시도
      </button>
    </p>
  );
}
