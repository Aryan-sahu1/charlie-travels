import Link from "next/link";
import PostTable from "@/components/dashboard/PostTable";
import PostFilters from "@/components/dashboard/PostFilters";
import { postListUrl } from "@/lib/dashboard-url";
import type { AdminPostList } from "@/lib/content-types";
export default function PostListing({
  data,
  status,
  query,
  seo = false,
}: {
  data: AdminPostList;
  status: string;
  query: string;
  seo?: boolean;
}) {
  const base = seo ? "/dashboard/seo" : "/dashboard/blogs";
  const pageCount = Math.ceil(data.total / data.pageSize);
  return (
    <section className="content-panel studio-posts" aria-label={seo ? "Article SEO" : "Blog posts"}>
      <PostFilters
        key={`${status}:${query}`}
        base={base}
        status={status}
        query={query}
        counts={data.counts}
      />
      {data.posts.length ? (
        <PostTable posts={data.posts} seo={seo} />
      ) : (
        <div className="studio-empty">
          <i className="bi bi-journal-plus" />
          <h2>{data.counts.all ? "No matching articles" : "Write your first article"}</h2>
          <p>
            {data.counts.all
              ? "Try another search or filter."
              : "Your published articles will appear on the website."}
          </p>
          <Link className="content-primary" href={data.counts.all ? base : "/dashboard/blogs/new"}>
            {data.counts.all ? "Clear filters" : "Create a post"}
          </Link>
        </div>
      )}
      <div className="studio-list-footer">
        <span>
          {data.total
            ? `${(data.page - 1) * data.pageSize + 1}-${Math.min(data.page * data.pageSize, data.total)} of ${data.total} articles`
            : "0 articles"}
        </span>
        {pageCount > 1 ? (
          <nav className="studio-pagination" aria-label="Article pagination">
            {data.page > 1 ? (
              <Link href={postListUrl(base, { status, query, page: data.page - 1 })}>Previous</Link>
            ) : (
              <span>Previous</span>
            )}
            <span>
              Page {data.page} of {pageCount}
            </span>
            {data.page < pageCount ? (
              <Link href={postListUrl(base, { status, query, page: data.page + 1 })}>Next</Link>
            ) : (
              <span>Next</span>
            )}
          </nav>
        ) : (
          <span>Saved in your database</span>
        )}
      </div>
    </section>
  );
}
