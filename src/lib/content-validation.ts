import sanitizeHtml from "sanitize-html";
import { blankSeo, pagePaths, type Post, type SeoFields, type PageSeo } from "@/lib/content-types";

export class InputError extends Error {}
export function cleanHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "br",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "strike",
      "sub",
      "sup",
      "mark",
      "span",
      "ul",
      "ol",
      "li",
      "blockquote",
      "pre",
      "code",
      "hr",
      "a",
      "img",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      "*": ["style"],
      th: ["colspan", "rowspan"],
      td: ["colspan", "rowspan"],
    },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|center|right|justify)$/],
        color: [/^#[0-9a-fA-F]{3,8}$/, /^rgb\([\d\s,]+\)$/],
        "background-color": [/^#[0-9a-fA-F]{3,8}$/, /^rgb\([\d\s,]+\)$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https", "http"] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          rel: "noopener noreferrer",
          ...(attribs.target ? { target: "_blank" } : {}),
        },
      }),
    },
  });
}
function text(value: unknown, max: number, label: string, required = false) {
  if (value === undefined || value === null) value = "";
  if (typeof value !== "string" || value.length > max || (required && !value.trim()))
    throw new InputError(`Please enter a valid ${label} (maximum ${max} characters).`);
  return value.trim();
}
function url(value: unknown, image = false) {
  const result = text(value, 500, "URL");
  if (!result) return "";
  if (image && /^\/(?!\/)[^\\\s?#]*$/.test(result)) return result;
  try {
    const parsed = new URL(result);
    if (["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password)
      return parsed.href;
  } catch {}
  throw new InputError("Use a valid http/https URL or a local image path.");
}
export function validateSeo(input: Record<string, unknown>): SeoFields {
  for (const key of ["noIndex", "noFollow"])
    if (input[key] !== undefined && typeof input[key] !== "boolean")
      throw new InputError("Invalid search indexing option.");
  return {
    ...blankSeo,
    metaTitle: text(input.metaTitle, 255, "SEO title"),
    metaDescription: text(input.metaDescription, 2000, "meta description"),
    canonicalUrl: url(input.canonicalUrl),
    ogTitle: text(input.ogTitle, 255, "social title"),
    ogDescription: text(input.ogDescription, 2000, "social description"),
    ogImage: url(input.ogImage, true),
    noIndex: input.noIndex === true,
    noFollow: input.noFollow === true,
  };
}
export function validatePost(
  input: Record<string, unknown>,
): Omit<Post, "id" | "updatedAt" | "publishedAt"> {
  const title = text(input.title, 255, "title", true);
  const slug = text(input.slug, 255, "slug", true);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    throw new InputError("The slug can contain lowercase letters, numbers and single hyphens.");
  const content = cleanHtml(text(input.content, 500000, "article content", true));
  if (!sanitizeHtml(content, { allowedTags: [], allowedAttributes: {} }).trim())
    throw new InputError("Please write some article text.");
  if (input.status !== "draft" && input.status !== "published")
    throw new InputError("Invalid publication status.");
  return {
    ...validateSeo(input),
    title,
    slug,
    content,
    excerpt: text(input.excerpt, 5000, "excerpt"),
    featuredImage: url(input.featuredImage, true),
    imageAlt: text(input.imageAlt, 255, "image description"),
    status: input.status,
  };
}
export function validatePageSeo(input: Record<string, unknown>): PageSeo {
  const pagePath = text(input.pagePath, 255, "page path", true);
  if (!pagePaths.includes(pagePath)) throw new InputError("Choose a supported website page.");
  return { ...validateSeo(input), pagePath };
}
