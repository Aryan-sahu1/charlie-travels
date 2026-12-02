import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { apiError, idFrom, readJson } from "@/lib/api";
import { savePost, deletePost } from "@/lib/content";
type Context = { params: Promise<{ id: string }> };
function refresh() {
  revalidateTag("content", { expire: 0 });
  revalidatePath("/blogs");
  revalidatePath("/blogs/[slug]", "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/dashboard/blogs");
  revalidatePath("/dashboard/seo");
}
export async function PUT(request: Request, context: Context) {
  try {
    await requireAdmin(request);
    const result = await savePost(await readJson(request), idFrom((await context.params).id));
    refresh();
    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    await requireAdmin(request);
    await deletePost(idFrom((await context.params).id));
    refresh();
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
