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

// 기록에 사진을 한 장씩 차례로 올리고, 올리지 못한 사진만 돌려줍니다.
export async function uploadPhotos(visitUrl: string, photos: Blob[]): Promise<Blob[]> {
  const failed: Blob[] = [];
  for (const photo of photos) {
    const body = new FormData();
    body.set("photo", photo);
    try {
      await send(`${visitUrl}/photos`, { method: "POST", body }, "사진을 올리지 못했습니다.");
    } catch {
      failed.push(photo);
    }
  }
  return failed;
}

export async function sendDelete(url: string): Promise<void> {
  await send(url, { method: "DELETE" }, "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
}
