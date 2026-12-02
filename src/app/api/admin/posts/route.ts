import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { apiError, readJson } from "@/lib/api";
import { getAdminPosts, savePost } from "@/lib/content";
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return Response.json(await getAdminPosts(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const result = await savePost(await readJson(request));
    revalidateTag("content", { expire: 0 });
    revalidatePath("/blogs");
    revalidatePath("/sitemap.xml");
    revalidatePath("/dashboard/blogs");
    revalidatePath("/dashboard/seo");
    return Response.json(result, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
