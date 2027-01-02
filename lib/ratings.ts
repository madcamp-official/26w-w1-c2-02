import type { SupabaseClient } from "@supabase/supabase-js";

export type RatingItem = { id: number; name: string };
// 항목 ID별 점수. 예: { "12": 4.5 }
export type Scores = Record<string, number>;

export const MAX_SCORE = 5;
export const MAX_ITEM_NAME = 20;

// 요청으로 받은 평점을 확인합니다. 0.5~5.0점, 0.5점 단위가 아니면 null을 돌려줍니다.
export function parseScores(value: unknown): Scores | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const valid = Object.entries(value).every(
    ([itemId, score]) =>
      /^[1-9]\d{0,14}$/.test(itemId) &&
      typeof score === "number" &&
      score > 0 &&
      score <= MAX_SCORE &&
      Number.isInteger(score * 2),
  );
  return valid ? (value as Scores) : null;
}

// 요청으로 받은 방문 기록 { memo, scores }를 확인합니다. 둘 중 하나만 있어도 됩니다.
export function parseVisit(body: unknown): { memo: string; scores: Scores | null } | { error: string } {
  const { memo, scores } = (body ?? {}) as { memo?: unknown; scores?: unknown };
  const text = typeof memo === "string" ? memo.trim() : "";
  const parsed = scores === undefined ? null : parseScores(scores);
  if (scores !== undefined && !parsed) return { error: "평점은 0.5점부터 5.0점까지 0.5점 단위로 입력해 주세요." };
  if (!text && Object.keys(parsed ?? {}).length === 0) return { error: "평점이나 메모를 입력해 주세요." };
  return { memo: text, scores: parsed };
}

// 지금 사용하는 항목의 평점이 있는 가장 최근 기록에서, 그 항목들의 평균을 구합니다. 뺀 항목의 평점은 세지 않습니다.
// visits는 최근 순이어야 하고, 해당하는 평점이 없으면 null입니다.
export function latestRating(visits: { ratings: { score: number; is_active: boolean }[] }[]): number | null {
  for (const { ratings } of visits) {
    const active = ratings.filter((rating) => rating.is_active);
    if (active.length > 0) return active.reduce((sum, { score }) => sum + score, 0) / active.length;
  }
  return null;
}

// 앞뒤 공백과 한글 자모 표기 차이 때문에 같은 이름이 두 번 들어가지 않게 합니다.
export function cleanItemName(name: string): string {
  return name.normalize("NFC").trim().replace(/\s+/g, " ");
}

// 지금 사용하는 내 평점 항목
export async function listRatingItems(db: SupabaseClient): Promise<RatingItem[]> {
  const { data } = await db
    .from("rating_items")
    .select("id, name")
    .eq("is_active", true)
    .order("id")
    .overrideTypes<RatingItem[], { merge: false }>()
    .throwOnError();
  return data;
}

// 전에 뺐던 이름이면 그 항목을 다시 켭니다.
export async function addRatingItem(db: SupabaseClient, name: string): Promise<RatingItem> {
  const { data } = await db
    .from("rating_items")
    .upsert({ name, is_active: true }, { onConflict: "user_id,name" })
    .select("id, name")
    .single<RatingItem>()
    .throwOnError();
  return data;
}

// 항목을 뺍니다. 이미 매긴 평점은 지난 기록에 남습니다.
export async function removeRatingItem(db: SupabaseClient, itemId: number): Promise<boolean> {
  const { data } = await db
    .from("rating_items")
    .update({ is_active: false })
    .eq("id", itemId)
    .select("id")
    .throwOnError();
  return data.length > 0;
}
