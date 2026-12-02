"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import SeoFieldsForm from "@/components/dashboard/SeoFieldsForm";
import { useEditorGuard } from "@/components/dashboard/editor-guard";
import { adminRequest } from "@/lib/admin-client";
import type { SeoFields } from "@/lib/content-types";
type Target =
  | { kind: "blog"; id: number; title: string; path: string; published: boolean }
  | { kind: "page"; title: string; path: string };
export default function SeoEditor({
  initialValue,
  target,
}: {
  initialValue: SeoFields;
  target: Target;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  useEditorGuard(dirty, busy);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await adminRequest(
        target.kind === "blog" ? `/api/admin/seo/blogs/${target.id}` : "/api/admin/seo",
        "PUT",
        target.kind === "blog" ? value : { ...value, pagePath: target.path },
      );
      setDirty(false);
      setError(false);
      setMessage("SEO settings saved and applied to the website.");
      router.refresh();
    } catch (error) {
      setError(true);
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="studio-page-title">
        <div>
          <span className="studio-eyebrow">
            {target.kind === "blog" ? "ARTICLE SEO" : "WEBSITE PAGE SEO"}
          </span>
          <h1>{target.title}</h1>
          <p>{target.path}</p>
        </div>
        <Link className="content-secondary" href="/dashboard/seo">
          <i className="bi bi-arrow-left" />
          All SEO settings
        </Link>
      </div>
      {message && (
        <div
          className={`studio-message${error ? " is-error" : ""}`}
          role={error ? "alert" : "status"}
        >
          {message}
        </div>
      )}
      <form onSubmit={save}>
        <fieldset disabled={busy} className="studio-fieldset">
          <div className="studio-seo-editor-layout">
            <section className="content-panel studio-form-card">
              <div className="studio-form-title">
                <h2>Search &amp; sharing settings</h2>
                <span className="studio-dirty">{dirty ? "Unsaved changes" : "Saved settings"}</span>
              </div>
              <SeoFieldsForm
                value={value}
                update={(key, next) => {
                  setValue((current) => ({ ...current, [key]: next }));
                  setDirty(true);
                  setMessage("");
                }}
              />
              <div className="studio-form-actions">
                <button type="submit" className="content-primary">
                  <i className="bi bi-check2" />
                  {busy ? "Saving..." : "Save SEO settings"}
                </button>
                {target.kind === "blog" && (
                  <Link className="content-secondary" href={`/dashboard/blogs/${target.id}/edit`}>
                    Edit article
                    <i className="bi bi-pencil-square" />
                  </Link>
                )}
              </div>
            </section>
            <aside className="studio-seo-preview">
              <section className="content-panel studio-form-card">
                <span className="studio-section-label">SEARCH PREVIEW</span>
                <div className="studio-search-result">
                  <span className="studio-search-brand">
                    <i className="bi bi-compass" />
                    Charlie Travels &amp; Cargo
                  </span>
                  <small>{target.path}</small>
                  <h2>{value.metaTitle || target.title}</h2>
                  <p>
                    {value.metaDescription ||
                      "Add a description to help readers understand what this page is about."}
                  </p>
                </div>
                <div className={`studio-index-note${value.noIndex ? " is-hidden" : ""}`}>
                  <i className={`bi bi-${value.noIndex ? "eye-slash" : "globe2"}`} />
                  <span>
                    {value.noIndex
                      ? "Search engines are asked not to index this page."
                      : "Search engines can index this page."}
                  </span>
                </div>
              </section>
              <section className="content-panel studio-form-card">
                <span className="studio-section-label">QUICK LINKS</span>
                {(target.kind === "page" || target.published) && (
                  <Link href={target.path} target="_blank" className="studio-quick-link">
                    View on website
                    <i className="bi bi-arrow-up-right" />
                  </Link>
                )}
                <Link href="/dashboard/seo" className="studio-quick-link">
                  Back to SEO management
                  <i className="bi bi-arrow-right" />
                </Link>
              </section>
            </aside>
          </div>
        </fieldset>
      </form>
    </>
  );
}
