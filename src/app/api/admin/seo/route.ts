import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { apiError, readJson } from "@/lib/api";
import { getAllPageSeo, savePageSeo } from "@/lib/content";
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return Response.json(await getAllPageSeo(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiError(error);
  }
}
export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    const path = await savePageSeo(await readJson(request));
    revalidateTag("content", { expire: 0 });
    revalidatePath(path);
    revalidatePath("/sitemap.xml");
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
