import { useLayoutEffect, useState } from "react";
import type { Scores } from "@/lib/ratings";

// 아직 저장하지 않은 평점과 메모를 식당별로 보관합니다.
// 마이페이지에 다녀오거나 새로 고쳐도 남고, 브라우저 탭을 닫으면 지워집니다. 고른 사진은 커서 보관하지 않습니다.
type Draft = { scores: Scores; memo: string };

const KEY = "drafts";
const EMPTY: Draft = { scores: {}, memo: "" };

// 저장소를 막아 둔 브라우저에서는 보관하지 않고 넘어갑니다.
function readDrafts(): Record<string, Draft> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

function writeDrafts(drafts: Record<string, Draft>) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(drafts));
  } catch {}
}

export function useDraft(placeId: number) {
  const [draft, setDraft] = useState(EMPTY);

  // 서버는 보관한 입력을 모르므로 화면이 뜬 직후에 채웁니다.
  useLayoutEffect(() => setDraft(readDrafts()[placeId] ?? EMPTY), [placeId]);

  function updateDraft(next: Draft) {
    setDraft(next);
    writeDrafts({ ...readDrafts(), [placeId]: next });
  }

  return { draft, updateDraft, clearDraft: () => updateDraft(EMPTY) };
}

// 평점 항목을 빼면 보관해 둔 그 항목의 점수만 지웁니다.
export function forgetItem(itemId: number) {
  const drafts = readDrafts();
  for (const draft of Object.values(drafts)) delete draft.scores[itemId];
  writeDrafts(drafts);
}
