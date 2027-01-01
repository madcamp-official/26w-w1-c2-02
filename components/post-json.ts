// 우리 서버에 JSON을 보내고, 실패하면 화면에 보여 줄 문장을 오류로 던집니다.
export async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("서버에 연결하지 못했습니다.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  return data as T;
}
