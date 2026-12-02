import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireDashboard } from "@/lib/dashboard";
import { getAdminPost } from "@/lib/content";
import PostEditor from "@/components/dashboard/PostEditor";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
export const metadata: Metadata = { title: "Edit article" };
type Props = { params: Promise<{ id: string }> };
export default function EditPostPage({ params }: Props) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <EditPost params={params} />
    </Suspense>
  );
}
async function EditPost({ params }: Props) {
  await requireDashboard();
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 4294967295) notFound();
  const post = await getAdminPost(Number(id));
  if (!post) notFound();
  return <PostEditor key={post.id} initialPost={post} />;
}
