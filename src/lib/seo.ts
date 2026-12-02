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
  const seo = await getPageSeo(path);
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
