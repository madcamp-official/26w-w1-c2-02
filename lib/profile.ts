import type { SupabaseClient } from "@supabase/supabase-js";

// 위치 정보 수집 동의. 아직 답하지 않았으면 null입니다.
export type Consent = boolean | null;

export async function getLocationConsent(db: SupabaseClient): Promise<Consent> {
  const { data } = await db
    .from("profiles")
    .select("location_consent")
    .maybeSingle<{ location_consent: Consent }>()
    .throwOnError();
  return data?.location_consent ?? null;
}

export async function setLocationConsent(db: SupabaseClient, userId: string, consent: boolean): Promise<void> {
  await db
    .from("profiles")
    .update({ location_consent: consent })
    .eq("id", userId)
    .select("id")
    .single()
    .throwOnError();
}
