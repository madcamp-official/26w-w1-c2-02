import MockPlaceDetail from "@/components/mock/MockPlaceDetail";
import { notFound } from "next/navigation";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  return <MockPlaceDetail key={id} placeId={Number(id)} />;
}
