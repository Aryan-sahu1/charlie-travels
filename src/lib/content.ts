import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { db } from "@/lib/db";
import {
  blankSeo,
  type Post,
  type PageSeo,
  type SeoFields,
  type AdminPostSummary,
  type AdminPostList,
} from "@/lib/content-types";
import { cleanHtml, validatePost, validatePageSeo, validateSeo } from "@/lib/content-validation";
import { HttpError } from "@/lib/auth";

const columns = `b.id, b.title, b.slug, b.excerpt, b.content, b.featured_image AS featuredImage,
 b.image_alt AS imageAlt, b.status, b.published_at AS publishedAt, b.updated_at AS updatedAt,
 s.meta_title AS metaTitle, s.meta_description AS metaDescription, s.canonical_url AS canonicalUrl,
 s.og_title AS ogTitle, s.og_description AS ogDescription, s.og_image AS ogImage,
 s.no_index AS noIndex, s.no_follow AS noFollow`;
function seo(row: RowDataPacket): SeoFields {
  return {
    metaTitle: row.metaTitle || "",
    metaDescription: row.metaDescription || "",
    canonicalUrl: row.canonicalUrl || "",
    ogTitle: row.ogTitle || "",
    ogDescription: row.ogDescription || "",
    ogImage: row.ogImage || "",
    noIndex: Boolean(row.noIndex),
    noFollow: Boolean(row.noFollow),
  };
}
function summary(row: RowDataPacket): AdminPostSummary {
  return {
    ...seo(row),
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt || "",
    featuredImage: row.featuredImage || "/images/gallery-6.webp",
    imageAlt: row.imageAlt || "",
    status: row.status,
    publishedAt: row.publishedAt ? row.publishedAt.replace(" ", "T") + "Z" : null,
    updatedAt: row.updatedAt.replace(" ", "T") + "Z",
  };
}
function post(row: RowDataPacket): Post {
  return { ...summary(row), content: cleanHtml(row.content) };
}
export async function getAdminPost(id: number): Promise<Post | null> {
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT ${columns} FROM blog b LEFT JOIN seo_management s ON s.blog_id=b.id WHERE b.id=? LIMIT 1`,
    [id],
  );
  return rows[0] ? post(rows[0]) : null;
}
export async function getAdminPostSummary(id: number): Promise<AdminPostSummary | null> {
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT ${columns.replace("b.content,", "")} FROM blog b LEFT JOIN seo_management s ON s.blog_id=b.id WHERE b.id=? LIMIT 1`,
    [id],
  );
  return rows[0] ? summary(rows[0]) : null;
}
export async function getAdminPostList(
  input: { status?: string; query?: string; page?: number } = {},
): Promise<AdminPostList> {
  const clauses: string[] = [];
  const values: (string | number)[] = [];
  if (input.status === "published" || input.status === "draft") {
    clauses.push("b.status=?");
    values.push(input.status);
  }
  const query = (input.query || "").slice(0, 200).trim();
  if (query) {
    clauses.push("(b.title LIKE ? OR b.slug LIKE ?)");
    values.push(`%${query}%`, `%${query}%`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const [[counts], [filtered]] = await Promise.all([
    db().execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS total, COALESCE(SUM(status='published'),0) AS published, COALESCE(SUM(status='draft'),0) AS draft FROM blog",
    ),
    db().execute<RowDataPacket[]>(`SELECT COUNT(*) AS total FROM blog b ${where}`, values),
  ]);
  const total = Number(filtered[0].total);
  const pageSize = 12;
  const page = Math.min(
    Math.max(1, Math.floor(input.page || 1)),
    Math.max(1, Math.ceil(total / pageSize)),
  );
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT ${columns.replace("b.content,", "")} FROM blog b LEFT JOIN seo_management s ON s.blog_id=b.id ${where} ORDER BY b.updated_at DESC,b.id DESC LIMIT ? OFFSET ?`,
    [...values, pageSize, (page - 1) * pageSize],
  );
  return {
    posts: rows.map(summary),
    total,
    page,
    pageSize,
    counts: {
      all: Number(counts[0].total),
      published: Number(counts[0].published),
      draft: Number(counts[0].draft),
    },
  };
}
export async function getPublishedPosts(): Promise<Post[]> {
  await connection();
  return cachedPublishedPosts();
}
async function cachedPublishedPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("content");
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT ${columns} FROM blog b LEFT JOIN seo_management s ON s.blog_id=b.id WHERE b.status='published' AND b.published_at <= UTC_TIMESTAMP() ORDER BY b.published_at DESC, b.id DESC`,
  );
  return rows.map(post);
}
export async function getPublishedPost(slug: string): Promise<Post | null> {
  await connection();
  return cachedPublishedPost(slug);
}
async function cachedPublishedPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content");
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT ${columns} FROM blog b LEFT JOIN seo_management s ON s.blog_id=b.id WHERE b.slug=? AND b.status='published' AND b.published_at <= UTC_TIMESTAMP() LIMIT 1`,
    [slug],
  );
  return rows[0] ? post(rows[0]) : null;
}
export async function getAdminPosts(): Promise<Post[]> {
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT ${columns} FROM blog b LEFT JOIN seo_management s ON s.blog_id=b.id ORDER BY b.updated_at DESC, b.id DESC`,
  );
  return rows.map(post);
}
const seoColumns = `meta_title AS metaTitle, meta_description AS metaDescription, canonical_url AS canonicalUrl, og_title AS ogTitle, og_description AS ogDescription, og_image AS ogImage, no_index AS noIndex, no_follow AS noFollow`;
export async function getPageSeo(path: string): Promise<SeoFields> {
  await connection();
  const result = await cachedPageSeo(path);
  if (!result.ok) {
    throw Object.assign(new Error("Database SEO lookup failed."), { code: result.code });
  }
  return result.value;
}
async function cachedPageSeo(
  path: string,
): Promise<{ ok: true; value: SeoFields } | { ok: false; code: string }> {
  "use cache";
  cacheLife("hours");
  cacheTag("content");
  let rows: RowDataPacket[];
  try {
    [rows] = await db().execute<RowDataPacket[]>(
      `SELECT ${seoColumns} FROM seo_management WHERE page_path=? LIMIT 1`,
      [path],
    );
  } catch (error) {
    // Cached errors lose custom properties when serialized in production.
    // Carry a safe failure value instead, and retry soon after an outage.
    cacheLife({ stale: 0, revalidate: 1, expire: 2 });
    const code = (error as { code?: unknown } | null)?.code;
    console.error("[SEO database] Lookup failed.", {
      code: typeof code === "string" ? code : "SEO_DATABASE_ERROR",
    });
    return { ok: false, code: "SEO_DATABASE_ERROR" };
  }
  return { ok: true, value: rows[0] ? seo(rows[0]) : { ...blankSeo } };
}
export async function getAllPageSeo(): Promise<PageSeo[]> {
  const [rows] = await db().execute<RowDataPacket[]>(
    `SELECT page_path AS pagePath, ${seoColumns} FROM seo_management WHERE page_path IS NOT NULL ORDER BY page_path`,
  );
  return rows.map((row) => ({ ...seo(row), pagePath: row.pagePath }));
}
function seoValues(value: SeoFields) {
  return [
    value.metaTitle || null,
    value.metaDescription || null,
    value.canonicalUrl || null,
    value.ogTitle || null,
    value.ogDescription || null,
    value.ogImage || null,
    Number(value.noIndex),
    Number(value.noFollow),
  ];
}
const seoInsert = `(meta_title,meta_description,canonical_url,og_title,og_description,og_image,no_index,no_follow,blog_id,page_path) VALUES (?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE meta_title=VALUES(meta_title),meta_description=VALUES(meta_description),canonical_url=VALUES(canonical_url),og_title=VALUES(og_title),og_description=VALUES(og_description),og_image=VALUES(og_image),no_index=VALUES(no_index),no_follow=VALUES(no_follow)`;
export async function savePost(input: Record<string, unknown>, id?: number) {
  const value = validatePost(input);
  const connection = await db().getConnection();
  try {
    await connection.beginTransaction();
    let oldSlug: string | null = null;
    if (id) {
      const [rows] = await connection.execute<RowDataPacket[]>(
        "SELECT slug FROM blog WHERE id=? FOR UPDATE",
        [id],
      );
      if (!rows.length) throw new HttpError("This article no longer exists.", 404);
      oldSlug = rows[0].slug;
      await connection.execute(
        "UPDATE blog SET title=?,slug=?,excerpt=?,content=?,featured_image=?,image_alt=?,status=?,published_at=IF(?='published',COALESCE(published_at,UTC_TIMESTAMP()),published_at) WHERE id=?",
        [
          value.title,
          value.slug,
          value.excerpt,
          value.content,
          value.featuredImage || null,
          value.imageAlt,
          value.status,
          value.status,
          id,
        ],
      );
    } else {
      const [result] = await connection.execute<ResultSetHeader>(
        "INSERT INTO blog(title,slug,excerpt,content,featured_image,image_alt,status,published_at) VALUES (?,?,?,?,?,?,?,IF(?='published',UTC_TIMESTAMP(),NULL))",
        [
          value.title,
          value.slug,
          value.excerpt,
          value.content,
          value.featuredImage || null,
          value.imageAlt,
          value.status,
          value.status,
        ],
      );
      id = result.insertId;
    }
    await connection.execute(`INSERT INTO seo_management ${seoInsert}`, [
      ...seoValues(value),
      id,
      null,
    ]);
    await connection.commit();
    return { id, slug: value.slug, oldSlug };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
export async function deletePost(id: number) {
  const [result] = await db().execute<ResultSetHeader>("DELETE FROM blog WHERE id=?", [id]);
  if (!result.affectedRows) throw new HttpError("Article not found.", 404);
}
export async function savePageSeo(input: Record<string, unknown>) {
  const value = validatePageSeo(input);
  await db().execute(`INSERT INTO seo_management ${seoInsert}`, [
    ...seoValues(value),
    null,
    value.pagePath,
  ]);
  return value.pagePath;
}
export async function saveBlogSeo(id: number, input: Record<string, unknown>) {
  const value = validateSeo(input);
  const connection = await db().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT slug FROM blog WHERE id=? FOR UPDATE",
      [id],
    );
    if (!rows.length) throw new HttpError("Article not found.", 404);
    await connection.execute(`INSERT INTO seo_management ${seoInsert}`, [
      ...seoValues(value),
      id,
      null,
    ]);
    await connection.commit();
    return rows[0].slug as string;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
