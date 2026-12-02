import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { apiError, idFrom, readJson } from "@/lib/api";
import { saveBlogSeo } from "@/lib/content";
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const slug = await saveBlogSeo(idFrom((await params).id), await readJson(request));
    revalidateTag("content", { expire: 0 });
    revalidatePath(`/blogs/${slug}`);
    revalidatePath("/blogs");
    revalidatePath("/sitemap.xml");
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
