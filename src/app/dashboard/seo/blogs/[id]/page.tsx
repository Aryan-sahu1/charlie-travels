import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireDashboard } from "@/lib/dashboard";
import { getAdminPostSummary } from "@/lib/content";
import SeoEditor from "@/components/dashboard/SeoEditor";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
export const metadata: Metadata = { title: "Article SEO" };
type Props = { params: Promise<{ id: string }> };
export default function BlogSeoPage({ params }: Props) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <BlogSeoDetails params={params} />
    </Suspense>
  );
}
async function BlogSeoDetails({ params }: Props) {
  await requireDashboard();
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 4294967295) notFound();
  const post = await getAdminPostSummary(Number(id));
  if (!post) notFound();
  return (
    <SeoEditor
      key={post.id}
      initialValue={post}
      target={{
        kind: "blog",
        id: post.id,
        title: post.title,
        path: `/blogs/${post.slug}`,
        published: post.status === "published",
      }}
    />
  );
}
