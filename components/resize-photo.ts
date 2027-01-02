import { fitSize } from "@/lib/photos";

// 올리기 전에 브라우저에서 사진을 줄여 JPEG로 바꿉니다. 새로 그린 그림이라 원본의 촬영 위치 정보도 남지 않습니다.
// 브라우저가 열 수 없는 형식(일부 브라우저의 HEIC 등)이면 오류를 던집니다.
export async function resizePhoto(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const canvas = document.createElement("canvas");
    const { width, height } = fitSize(image.naturalWidth, image.naturalHeight);
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff"; // JPEG에는 투명한 부분이 없어, 칠하지 않으면 검게 나옵니다.
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
    if (!blob) throw new Error("사진을 줄이지 못했습니다.");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
