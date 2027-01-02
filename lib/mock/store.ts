"use client";

import { useEffect, useState } from "react";
import { initialData } from "./data";
import type { MockData } from "./types";

const key = "ttogaljido.mock.v1";

export function useMockStore() {
  const [data, setData] = useState<MockData>();
  const [error, setError] = useState("");

  useEffect(() => {
    function load() {
      try {
        const raw = localStorage.getItem(key);
        const state = raw === null ? initialData() : JSON.parse(raw);
        if (!Array.isArray(state?.places) || !Array.isArray(state.criteria) ||
            !state.visitsByPlace || !state.ratingsByVisit || !Number.isSafeInteger(state.nextId)) {
          throw new Error();
        }
        setData(state);
        setError("");
      } catch {
        setError("개발 데이터를 읽지 못했습니다. 브라우저 저장 권한을 확인하거나 초기화해 주세요.");
      }
    }
    load();
    window.addEventListener("storage", load);
    window.addEventListener("pageshow", load);
    return () => {
      window.removeEventListener("storage", load);
      window.removeEventListener("pageshow", load);
    };
  }, []);

  function save(next: MockData) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setData(next);
      setError("");
      return true;
    } catch {
      setError("저장하지 못했습니다. 브라우저 저장 권한과 남은 공간을 확인해 주세요.");
      return false;
    }
  }

  function update(change: (draft: MockData) => void) {
    if (!data) return false;
    const draft = structuredClone(data);
    change(draft);
    return save(draft);
  }

  function reset() {
    return confirm("이 브라우저의 개발용 변경 사항을 모두 초기화할까요?") && save(initialData());
  }
  return { data, error, update, reset };
}
