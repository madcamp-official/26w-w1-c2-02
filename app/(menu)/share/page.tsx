import Link from "next/link";
import SavePlace from "@/components/SavePlace";

// 설치한 앱을 카카오맵의 공유 메뉴에서 고르면 열리는 화면(안드로이드).
// 안드로이드는 링크를 url이 아니라 text나 title에 담아 보내므로 모두 합쳐 읽습니다.
export default async function SharePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { title, text, url } = await searchParams;
  const shared = [title, text, url].flat().filter(Boolean).join("\n");
  return (
    <main>
      <h1>식당 저장</h1>
      <SavePlace sharedText={shared} />
      <p>
        <Link href="/">내 식당 목록</Link>
      </p>
    </main>
  );
}
