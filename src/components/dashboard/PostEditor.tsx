"use client";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import RichTextEditor from "@/components/dashboard/RichTextEditor";
import SeoForm from "@/components/dashboard/SeoFieldsForm";
import { useEditorGuard } from "@/components/dashboard/editor-guard";
import { adminRequest } from "@/lib/admin-client";
import type { Post } from "@/lib/content-types";

export default function PostEditor({ initialPost }: { initialPost: Post }) {
  const router = useRouter();
  const [editing, setEditing] = useState(initialPost);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState(false);
  useEditorGuard(dirty, busy);
  function notify(value: string, error = false) {
    setMessage(value);
    setFailure(error);
  }
  function change(key: keyof Post, value: string | boolean) {
    setEditing((post) => ({ ...post, [key]: value }));
    setDirty(true);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status =
      button?.value === "publish"
        ? "published"
        : button?.value === "draft"
          ? "draft"
          : editing.status;
    setBusy(true);
    setMessage("");
    try {
      const result = await adminRequest<{ id: number }>(
        editing.id ? `/api/admin/posts/${editing.id}` : "/api/admin/posts",
        editing.id ? "PUT" : "POST",
        { ...editing, status },
      );
      setEditing({ ...editing, id: result.id, status });
      setDirty(false);
      router.push(`/dashboard/blogs?saved=${status}`);
      router.refresh();
    } catch (error) {
      notify((error as Error).message, true);
      setBusy(false);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      change("featuredImage", result.url);
      notify("Cover uploaded. Save your article to keep this change.");
    } catch (error) {
      notify((error as Error).message, true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="studio-page-title">
        <div>
          <span className="studio-eyebrow">BLOG EDITOR</span>
          <h1>{initialPost.id ? "Edit article" : "Create a new article"}</h1>
          <p>Write your story, choose a cover, and publish when it is ready.</p>
        </div>
        {initialPost.id > 0 && initialPost.status === "published" && (
          <Link className="content-secondary" href={`/blogs/${initialPost.slug}`} target="_blank">
            View live article <i className="bi bi-arrow-up-right" />
          </Link>
        )}
      </div>
      {message && (
        <div
          className={`studio-message${failure ? " is-error" : ""}`}
          role={failure ? "alert" : "status"}
        >
          {message}
        </div>
      )}
      <form onSubmit={save}>
        <fieldset disabled={busy} className="studio-fieldset">
          <div className="studio-edit-bar">
            <Link href="/dashboard/blogs" className="studio-back">
              <i className="bi bi-arrow-left" />
              All articles
            </Link>
            <span className={`studio-status ${editing.status}`}>{editing.status}</span>
            <span className="studio-dirty">{dirty ? "Unsaved changes" : "Ready to edit"}</span>
            <button type="submit" className="content-secondary" value="draft">
              Save draft
            </button>
            <button type="submit" className="content-primary" value="publish">
              <i className="bi bi-send" />
              {busy
                ? "Saving..."
                : editing.status === "published"
                  ? "Update & publish"
                  : "Publish post"}
            </button>
          </div>
          <div className="studio-editor-layout">
            <div className="studio-editor-main">
              <section className="content-panel studio-form-card">
                <span className="studio-section-label">01 / THE STORY</span>
                <label>
                  Article title
                  <input
                    className="studio-title-input"
                    required
                    maxLength={255}
                    value={editing.title}
                    placeholder="Give your story a great title..."
                    onChange={(e) => {
                      const value = e.target.value;
                      change("title", value);
                      if (
                        !editing.id &&
                        (!editing.slug ||
                          editing.slug ===
                            editing.title
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, "-")
                              .replace(/^-|-$/g, ""))
                      )
                        change(
                          "slug",
                          value
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-|-$/g, ""),
                        );
                    }}
                  />
                </label>
                <label>
                  URL slug
                  <div className="studio-slug">
                    <span>/blogs/</span>
                    <input
                      required
                      maxLength={255}
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      value={editing.slug}
                      onChange={(e) => change("slug", e.target.value)}
                    />
                  </div>
                </label>
                <label>
                  Short introduction
                  <textarea
                    rows={3}
                    value={editing.excerpt}
                    onChange={(e) => change("excerpt", e.target.value)}
                    placeholder="Give readers a reason to keep reading..."
                  />
                </label>
                <div className="studio-content-label">Article content</div>
                <RichTextEditor
                  key={editing.id}
                  value={editing.content}
                  onBusy={setBusy}
                  onChange={(html) => change("content", html)}
                  disabled={busy}
                />
              </section>
            </div>
            <aside className="studio-editor-aside">
              <section className="content-panel studio-form-card">
                <span className="studio-section-label">02 / COVER IMAGE</span>
                <div className="studio-image-preview">
                  <Image
                    src={editing.featuredImage || "/images/gallery-6.webp"}
                    alt={editing.imageAlt || "Article cover preview"}
                    fill
                    sizes="350px"
                    unoptimized
                  />
                </div>
                <label className="studio-upload">
                  <i className="bi bi-cloud-arrow-up" />
                  Upload cover
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void upload(e.target.files?.[0])}
                  />
                </label>
                <small>JPG, PNG or WebP. Maximum 5 MB.</small>
                <label>
                  Image URL
                  <input
                    value={editing.featuredImage}
                    maxLength={500}
                    onChange={(e) => change("featuredImage", e.target.value)}
                    placeholder="/images/... or https://..."
                  />
                </label>
                <label>
                  Image alt text
                  <input
                    value={editing.imageAlt}
                    maxLength={255}
                    onChange={(e) => change("imageAlt", e.target.value)}
                    placeholder="Describe your cover image"
                  />
                </label>
              </section>
              <section className="content-panel studio-form-card">
                <span className="studio-section-label">03 / SEARCH &amp; SOCIAL</span>
                <SeoForm value={editing} update={change} />
                <div className="content-preview">
                  <small>SEARCH PREVIEW</small>
                  <span>/blogs/{editing.slug || "your-story"}</span>
                  <h3>{editing.metaTitle || editing.title || "Your story title"}</h3>
                  <p>
                    {editing.metaDescription ||
                      editing.excerpt ||
                      "Your page description appears here."}
                  </p>
                </div>
              </section>
            </aside>
          </div>
        </fieldset>
      </form>
    </>
  );
}
