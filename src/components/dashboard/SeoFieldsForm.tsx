"use client";
import type { SeoFields } from "@/lib/content-types";
export default function SeoForm({
  value,
  update,
}: {
  value: SeoFields;
  update: (key: keyof SeoFields, value: string | boolean) => void;
}) {
  return (
    <div className="studio-seo-fields">
      <label>
        SEO title
        <input
          maxLength={255}
          value={value.metaTitle}
          onChange={(e) => update("metaTitle", e.target.value)}
          placeholder="Title shown in search results"
        />
        <small>{value.metaTitle.length} characters. Suggested: 50-60.</small>
      </label>
      <label>
        Meta description
        <textarea
          maxLength={2000}
          rows={3}
          value={value.metaDescription}
          onChange={(e) => update("metaDescription", e.target.value)}
          placeholder="A clear summary of this page"
        />
        <small>{value.metaDescription.length} characters. Suggested: 150-160.</small>
      </label>
      <label>
        Canonical URL
        <input
          type="url"
          value={value.canonicalUrl}
          onChange={(e) => update("canonicalUrl", e.target.value)}
          placeholder="Optional - defaults to this page's URL"
        />
      </label>
      <details>
        <summary>Social sharing &amp; indexing</summary>
        <label>
          Social title
          <input
            maxLength={255}
            value={value.ogTitle}
            onChange={(e) => update("ogTitle", e.target.value)}
          />
        </label>
        <label>
          Social description
          <textarea
            rows={2}
            value={value.ogDescription}
            onChange={(e) => update("ogDescription", e.target.value)}
          />
        </label>
        <label>
          Social image URL
          <input
            value={value.ogImage}
            onChange={(e) => update("ogImage", e.target.value)}
            placeholder="https://... or /images/..."
          />
        </label>
        <label className="studio-check">
          <input
            type="checkbox"
            checked={value.noIndex}
            onChange={(e) => update("noIndex", e.target.checked)}
          />
          Hide from search engines (noindex)
        </label>
        <label className="studio-check">
          <input
            type="checkbox"
            checked={value.noFollow}
            onChange={(e) => update("noFollow", e.target.checked)}
          />
          Ask search engines not to follow links (nofollow)
        </label>
      </details>
    </div>
  );
}
