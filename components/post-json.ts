// 우리 서버에 요청을 보내고, 실패하면 화면에 보여 줄 문장을 오류로 던집니다.
async function send<T>(url: string, init: RequestInit, failMessage: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new Error("서버에 연결하지 못했습니다.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? failMessage);
  return data as T;
}

function sendJson<T>(method: "POST" | "PATCH", url: string, body: unknown): Promise<T> {
  return send<T>(
    url,
    { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  );
}

export const postJson = <T>(url: string, body: unknown) => sendJson<T>("POST", url, body);
export const patchJson = <T>(url: string, body: unknown) => sendJson<T>("PATCH", url, body);

export async function sendDelete(url: string): Promise<void> {
  await send(url, { method: "DELETE" }, "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
}
