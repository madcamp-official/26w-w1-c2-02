import Link from "next/link";
import SavePlace from "@/components/SavePlace";

// 카카오맵에서 공유하면 열리는 화면. 링크가 어느 칸으로 올지 앱마다 달라서 모두 합쳐 읽습니다.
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
