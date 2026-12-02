// One-time migration of the existing website articles. Does not overwrite edits.
const mysql = require("mysql2/promise");
require("@next/env").loadEnvConfig(process.cwd());
const { blogPosts } = require("../src/data/blog.ts");
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    charset: "utf8mb4",
    timezone: "Z",
  });
  let inserted = 0;
  try {
    await connection.beginTransaction();
    for (const post of blogPosts) {
      const [existing] = await connection.execute("SELECT id FROM blog WHERE slug=?", [post.slug]);
      if (existing.length) continue;
      const html =
        `<blockquote><p>${escape(post.takeaway)}</p></blockquote>` +
        post.sections
          .map(
            (section) =>
              `<h2>${escape(section.title)}</h2>` +
              section.paragraphs.map((text) => `<p>${escape(text)}</p>`).join("") +
              (section.checklist
                ? "<ul>" +
                  section.checklist.map((text) => `<li>${escape(text)}</li>`).join("") +
                  "</ul>"
                : ""),
          )
          .join("");
      const [result] = await connection.execute(
        "INSERT INTO blog(title,slug,excerpt,content,featured_image,image_alt,status,published_at) VALUES (?,?,?,?,?,?,'published',?)",
        [
          post.title,
          post.slug,
          post.excerpt,
          html,
          `/images/${post.image}`,
          post.imageAlt,
          `${post.date} 00:00:00`,
        ],
      );
      await connection.execute(
        "INSERT INTO seo_management(blog_id,meta_title,meta_description) VALUES (?,?,?)",
        [result.insertId, post.title, post.excerpt],
      );
      inserted++;
    }
    await connection.commit();
    console.log(
      `Migrated ${inserted} existing articles. Existing database articles were preserved.`,
    );
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
})().catch((error) => {
  console.error("Migration failed:", error.code || error.name);
  process.exitCode = 1;
});
