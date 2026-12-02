import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireDashboard } from "@/lib/dashboard";
import { getPageSeo } from "@/lib/content";
import { seoPages } from "@/lib/content-types";
import SeoEditor from "@/components/dashboard/SeoEditor";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
export const metadata: Metadata = { title: "Page SEO" };
type Props = { params: Promise<{ page: string }> };
export default function PageSeoPage({ params }: Props) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <PageSeoDetails params={params} />
    </Suspense>
  );
}
async function PageSeoDetails({ params }: Props) {
  await requireDashboard();
  const { page } = await params;
  const target = seoPages.find((item) => item.key === page);
  if (!target) notFound();
  const initialValue = await getPageSeo(target.path);
  return (
    <SeoEditor
      key={page}
      initialValue={initialValue}
      target={{ kind: "page", title: target.title, path: target.path }}
    />
  );
}
