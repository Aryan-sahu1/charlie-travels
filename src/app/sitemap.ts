import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getPageSeo, getPublishedPosts } from "@/lib/content";
import { pagePaths } from "@/lib/content-types";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, pages] = await Promise.all([
    getPublishedPosts(),
    Promise.all(pagePaths.map(async (path) => ({ path, seo: await getPageSeo(path) }))),
  ]);
  return [
    ...pages
      .filter((page) => !page.seo.noIndex)
      .map(({ path }) => ({
        url: new URL(path, siteUrl).href,
        changeFrequency: "weekly" as const,
        priority: path === "/" ? 1 : 0.8,
      })),
    ...posts
      .filter((post) => !post.noIndex)
      .map((post) => ({
        url: new URL(`/blogs/${post.slug}`, siteUrl).href,
        lastModified: post.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
  ];
}
