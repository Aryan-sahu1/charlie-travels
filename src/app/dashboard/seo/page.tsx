import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { requireDashboard, listFilters, type DashboardSearch } from "@/lib/dashboard";
import { getAdminPostList, getAllPageSeo } from "@/lib/content";
import { seoPages } from "@/lib/content-types";
import PostListing from "@/components/dashboard/PostListing";
import DashboardLoading from "@/components/dashboard/DashboardLoading";
export const metadata: Metadata = { title: "SEO management" };
export default function SeoPage({ searchParams }: { searchParams: DashboardSearch }) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <SeoOverview searchParams={searchParams} />
    </Suspense>
  );
}
async function SeoOverview({ searchParams }: { searchParams: DashboardSearch }) {
  await requireDashboard();
  const filters = listFilters(await searchParams);
  const [data, pages] = await Promise.all([getAdminPostList(filters), getAllPageSeo()]);
  return (
    <>
      <div className="studio-page-title">
        <div>
          <span className="studio-eyebrow">SEARCH &amp; DISCOVERY</span>
          <h1>SEO management</h1>
          <p>Manage search titles, descriptions and sharing for every page.</p>
        </div>
        <Link href="/sitemap.xml" target="_blank" className="content-secondary">
          View sitemap
          <i className="bi bi-arrow-up-right" />
        </Link>
      </div>
      <section aria-labelledby="website-seo-title">
        <div className="studio-section-heading">
          <h2 id="website-seo-title">Website pages</h2>
          <span>{seoPages.length} pages</span>
        </div>
        <div className="studio-seo-pages">
          {seoPages.map((page) => {
            const saved = pages.find((item) => item.pagePath === page.path);
            return (
              <Link
                href={`/dashboard/seo/pages/${page.key}`}
                className="studio-seo-page"
                key={page.key}
              >
                <span className="studio-seo-page-icon">
                  <i
                    className={`bi bi-${page.key === "home" ? "house-door" : "file-earmark-text"}`}
                  />
                </span>
                <div>
                  <h3>{page.title}</h3>
                  <small>{page.path}</small>
                </div>
                <span className={`studio-seo-indicator${saved?.metaTitle ? " is-set" : ""}`}>
                  {saved?.metaTitle ? "Configured" : "Default"}
                </span>
                <i className="bi bi-arrow-up-right" />
              </Link>
            );
          })}
        </div>
      </section>
      <div className="studio-section-heading">
        <div>
          <h2>Article SEO</h2>
          <p>Open an article to manage its search appearance.</p>
        </div>
        <span>{data.counts.all} articles</span>
      </div>
      <PostListing data={data} status={filters.status} query={filters.query} seo />
    </>
  );
}
