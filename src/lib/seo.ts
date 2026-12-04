import "server-only";
import type { Metadata } from "next";
import { getPageSeo } from "@/lib/content";
import type { SeoFields } from "@/lib/content-types";

export function seoMetadata(
  seo: SeoFields,
  fallback: { title: string; description: string; path: string; image?: string },
): Metadata {
  const title = seo.metaTitle || fallback.title;
  const description = seo.metaDescription || fallback.description;
  const image = seo.ogImage || fallback.image || "/images/gallery-1.webp";
  return {
    title: seo.metaTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: seo.canonicalUrl || fallback.path },
    robots: { index: !seo.noIndex, follow: !seo.noFollow },
    openGraph: {
      title: seo.ogTitle || title,
      description: seo.ogDescription || description,
      url: fallback.path,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.ogTitle || title,
      description: seo.ogDescription || description,
      images: [image],
    },
  };
}
export async function pageMetadata(path: string, fallback: Metadata): Promise<Metadata> {
  let seo: SeoFields;
  try {
    seo = await getPageSeo(path);
  } catch (error) {
    // Optional SEO overrides must not take a static public page offline.
    // Do not swallow Next.js rendering signals or unrelated programming errors.
    const code = (error as { code?: unknown } | null)?.code;
    const databaseErrors = [
      "SEO_DATABASE_ERROR",
      "ECONNREFUSED",
      "ETIMEDOUT",
      "ENOTFOUND",
      "EAI_AGAIN",
      "EHOSTUNREACH",
      "ENETUNREACH",
      "PROTOCOL_CONNECTION_LOST",
      "ER_ACCESS_DENIED_ERROR",
      "ER_BAD_DB_ERROR",
      "ER_NO_SUCH_TABLE",
      "ER_BAD_FIELD_ERROR",
      "ER_CON_COUNT_ERROR",
      "ER_USER_LIMIT_REACHED",
    ];
    if (typeof code !== "string" || !databaseErrors.includes(code)) throw error;
    console.error("[pageMetadata] Database SEO unavailable; using page defaults.", { path, code });
    return fallback;
  }
  const fallbackTitle =
    typeof fallback.title === "string"
      ? fallback.title
      : fallback.title && "absolute" in fallback.title
        ? fallback.title.absolute
        : "Charlie Travels & Cargo";
  const result = seoMetadata(seo, {
    title: fallbackTitle || "Charlie Travels & Cargo",
    description: fallback.description || "Travel and parcel services from Charlie Travels & Cargo.",
    path,
  });
  return {
    ...fallback,
    ...result,
    title: seo.metaTitle ? { absolute: seo.metaTitle } : fallback.title,
    openGraph: {
      ...fallback.openGraph,
      ...result.openGraph,
      images: seo.ogImage ? [seo.ogImage] : fallback.openGraph?.images || result.openGraph?.images,
    },
    twitter: { ...fallback.twitter, ...result.twitter },
  };
}
