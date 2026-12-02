import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { requireDashboard, listFilters, type DashboardSearch } from "@/lib/dashboard";
import { getAdminPostList } from "@/lib/content";
import PostListing from "@/components/dashboard/PostListing";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
export const metadata: Metadata = { title: "Blog posts" };
export default function BlogPostsPage({ searchParams }: { searchParams: DashboardSearch }) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <BlogPosts searchParams={searchParams} />
    </Suspense>
  );
}
async function BlogPosts({ searchParams }: { searchParams: DashboardSearch }) {
  await requireDashboard();
  const search = await searchParams;
  const filters = listFilters(search);
  const data = await getAdminPostList(filters);
  const message =
    search.saved === "published"
      ? "Article published. It is now visible on your website."
      : search.saved === "draft"
        ? "Draft saved. It is visible only in your dashboard."
        : null;
  return (
    <>
      <div className="studio-page-title">
        <div>
          <span className="studio-eyebrow">CONTENT LIBRARY</span>
          <h1>
            Blog posts <span>{data.counts.all}</span>
          </h1>
          <p>Write, manage and publish articles for the Charlie Journal.</p>
        </div>
        <Link href="/dashboard/blogs/new" className="content-primary">
          <i className="bi bi-plus-lg" />
          New post
        </Link>
      </div>
      {message && (
        <div className="studio-message" role="status">
          <i className="bi bi-check-circle" />
          {message}
        </div>
      )}
      <div className="studio-stats">
        {[
          {
            label: "All articles",
            value: data.counts.all,
            icon: "journal-text",
            href: "/dashboard/blogs",
          },
          {
            label: "Published",
            value: data.counts.published,
            icon: "globe2",
            href: "/dashboard/blogs?status=published",
          },
          {
            label: "Drafts",
            value: data.counts.draft,
            icon: "pencil-square",
            href: "/dashboard/blogs?status=draft",
          },
        ].map((item) => (
          <Link href={item.href} key={item.label}>
            <i className={`bi bi-${item.icon}`} />
            <div>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
            <i className="bi bi-arrow-up-right" />
          </Link>
        ))}
      </div>
      <PostListing data={data} status={filters.status} query={filters.query} />
    </>
  );
}
