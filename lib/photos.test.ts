import assert from "node:assert/strict";
import { test } from "node:test";
import { fitSize, parsePhoto } from "./photos.ts";

test("긴 변을 1600픽셀에 맞추고, 작은 사진은 그대로 둔다", () => {
  assert.deepEqual(fitSize(4000, 3000), { width: 1600, height: 1200 });
  assert.deepEqual(fitSize(3000, 4000), { width: 1200, height: 1600 });
  assert.deepEqual(fitSize(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fitSize(10000, 1), { width: 1600, height: 1 });
});

test("JPEG만 받고, 종류는 이름표가 아니라 내용으로 판단한다", async () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  const isAccepted = async (value: unknown) => "bytes" in (await parsePhoto(value));

  assert.equal(await isAccepted(new Blob([jpeg])), true);
  assert.equal(await isAccepted(new Blob([png], { type: "image/jpeg" })), false);
  assert.equal(await isAccepted(new Blob([])), false);
  for (const value of [null, undefined, "photo.jpg"]) assert.equal(await isAccepted(value), false);
});

test("4MB가 넘는 사진은 받지 않는다", async () => {
  const photo = (size: number) => {
    const bytes = new Uint8Array(size);
    bytes.set([0xff, 0xd8, 0xff]);
    return new Blob([bytes]);
  };
  const limit = 4 * 1024 * 1024;
  assert.ok("bytes" in (await parsePhoto(photo(limit))));
  assert.ok("error" in (await parsePhoto(photo(limit + 1))));
});
