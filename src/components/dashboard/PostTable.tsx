"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { postDate, type AdminPostSummary } from "@/lib/content-types";
import { adminRequest } from "@/lib/admin-client";
export default function PostTable({
  posts,
  seo = false,
}: {
  posts: AdminPostSummary[];
  seo?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  async function remove(post: AdminPostSummary) {
    if (busy || !window.confirm(`Permanently delete "${post.title}" and its SEO settings?`)) return;
    setBusy(post.id);
    setError("");
    try {
      await adminRequest(`/api/admin/posts/${post.id}`, "DELETE");
      router.refresh();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <>
      {error && (
        <div className="studio-message is-error" role="alert">
          {error}
        </div>
      )}
      <div className="studio-table-scroll">
        <table className="studio-post-table">
          <thead>
            <tr>
              <th>Article</th>
              <th>{seo ? "Search visibility" : "Status"}</th>
              <th>Updated</th>
              <th className="studio-actions-heading">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td>
                  <div className="studio-post-info">
                    <div className="studio-thumb">
                      <Image src={post.featuredImage} alt="" fill sizes="60px" unoptimized />
                    </div>
                    <div>
                      <Link
                        className="studio-post-title"
                        href={
                          seo
                            ? `/dashboard/seo/blogs/${post.id}`
                            : `/dashboard/blogs/${post.id}/edit`
                        }
                      >
                        {post.title}
                      </Link>
                      <small>
                        {seo
                          ? post.metaDescription || "No meta description yet"
                          : `/blogs/${post.slug}`}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  {seo ? (
                    <span className={`studio-status ${post.noIndex ? "draft" : "published"}`}>
                      <i />
                      {post.noIndex ? "Noindex" : "Indexable"}
                    </span>
                  ) : (
                    <span className={`studio-status ${post.status}`}>
                      <i />
                      {post.status}
                    </span>
                  )}
                </td>
                <td className="studio-date">{postDate(post.updatedAt)}</td>
                <td>
                  <div className="studio-actions">
                    <Link
                      className="studio-edit-action"
                      href={
                        seo ? `/dashboard/seo/blogs/${post.id}` : `/dashboard/blogs/${post.id}/edit`
                      }
                    >
                      <i className={`bi bi-${seo ? "search" : "pencil-square"}`} />
                      <span>{seo ? "Edit SEO" : "Edit"}</span>
                      <span className="visually-hidden"> {post.title}</span>
                    </Link>
                    {!seo && (
                      <Link
                        href={`/dashboard/seo/blogs/${post.id}`}
                        title="Manage article SEO"
                        aria-label={`SEO for ${post.title}`}
                      >
                        <i className="bi bi-search" />
                      </Link>
                    )}
                    {post.status === "published" && (
                      <Link
                        href={`/blogs/${post.slug}`}
                        target="_blank"
                        title="View live article"
                        aria-label={`View ${post.title}`}
                      >
                        <i className="bi bi-arrow-up-right" />
                      </Link>
                    )}
                    {!seo && (
                      <button
                        type="button"
                        disabled={busy !== null}
                        className="studio-delete"
                        title="Delete article"
                        aria-label={`Delete ${post.title}`}
                        onClick={() => void remove(post)}
                      >
                        <i className={`bi bi-${busy === post.id ? "hourglass-split" : "trash3"}`} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
