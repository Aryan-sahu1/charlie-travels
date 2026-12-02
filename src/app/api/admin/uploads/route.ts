import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { requireAdmin, HttpError } from "@/lib/auth";
import { apiError } from "@/lib/api";
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    if (!request.headers.get("content-type")?.startsWith("multipart/form-data"))
      throw new HttpError("Choose an image file.", 400);
    const reader = request.body?.getReader();
    if (!reader) throw new HttpError("Missing image.", 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 6 * 1024 * 1024) {
        await reader.cancel();
        throw new HttpError("Maximum image size is 5 MB.", 413);
      }
      chunks.push(part.value);
    }
    const data = await new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": request.headers.get("content-type")! },
    }).formData();
    const file = data.get("file");
    if (
      !(file instanceof File) ||
      file.size > 5 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    )
      throw new HttpError("Choose a JPG, PNG or WebP image under 5 MB.", 400);
    let image: Buffer;
    try {
      const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25000000 });
      const info = await input.metadata();
      if (!["jpeg", "png", "webp"].includes(info.format || "")) throw new Error();
      image = await input
        .rotate()
        .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      throw new HttpError("This image is invalid or too large to process.", 400);
    }
    const directory = path.join(process.cwd(), ".local-uploads");
    await mkdir(directory, { recursive: true });
    const filename = `${randomUUID()}.webp`;
    await writeFile(path.join(directory, filename), image, { flag: "wx" });
    return Response.json({ url: `/media/${filename}` }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
