export type SeoFields = {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  noIndex: boolean;
  noFollow: boolean;
};
export type Post = SeoFields & {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  imageAlt: string;
  status: "draft" | "published";
  publishedAt: string | null;
  updatedAt: string;
};
export type PageSeo = SeoFields & { pagePath: string };
export type AdminPostSummary = Omit<Post, "content">;
export type AdminPostList = {
  posts: AdminPostSummary[];
  total: number;
  page: number;
  pageSize: number;
  counts: { all: number; published: number; draft: number };
};
export type PostCard = Pick<
  Post,
  "title" | "slug" | "excerpt" | "featuredImage" | "imageAlt" | "publishedAt"
> & { minutes: number };
export function toPostCard(post: Post): PostCard {
  return {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    featuredImage: post.featuredImage,
    imageAlt: post.imageAlt,
    publishedAt: post.publishedAt,
    minutes: postMinutes(post),
  };
}
export const pagePaths = [
  "/",
  "/blogs",
  "/about-us",
  "/services",
  "/gallery",
  "/contact-us",
  "/tracking",
  "/privacy-policy",
];
export const seoPages = pagePaths.map((path) => ({
  path,
  key: path === "/" ? "home" : path.slice(1),
  title:
    path === "/"
      ? "Home"
      : path
          .slice(1)
          .split("-")
          .map((word) => word[0].toUpperCase() + word.slice(1))
          .join(" "),
}));
export const blankSeo: SeoFields = {
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  noIndex: false,
  noFollow: false,
};
export const blankPost: Post = {
  ...blankSeo,
  id: 0,
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  featuredImage: "/images/gallery-6.webp",
  imageAlt: "",
  status: "draft",
  publishedAt: null,
  updatedAt: "",
};
export function postMinutes(post: Pick<Post, "content">) {
  return Math.max(
    1,
    Math.ceil(
      post.content
        .replace(/<[^>]*>/g, " ")
        .split(/\s+/)
        .filter(Boolean).length / 200,
    ),
  );
}
export function postDate(date: string | null) {
  return date
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(
        new Date(date),
      )
    : "Draft";
}
