// Integration test against the running local app. Only its own temporary rows are removed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const sharp = require("sharp");
const mysql = require("mysql2/promise");
require("@next/env").loadEnvConfig(process.cwd());
const base = process.env.TEST_URL || "http://localhost:3000";
let cookie = "";
let id;
let uploadPath;
let oldSeo;
async function call(path, method = "GET", data, authenticated = true, origin = base) {
  const response = await fetch(base + path, {
    method,
    redirect: "manual",
    headers: {
      ...(authenticated && cookie ? { Cookie: cookie } : {}),
      ...(method !== "GET" ? { Origin: origin } : {}),
      ...(data ? { "Content-Type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  return response;
}
async function json(response) {
  const value = await response.json();
  assert.ok(response.ok, JSON.stringify(value));
  return value;
}
(async () => {
  const creds = fs.readFileSync(".local-backups/admin-access.txt", "utf8");
  const password = creds.match(/^Password: (.+)$/m)[1];
  assert.equal((await call("/api/admin/posts", "GET", null, false)).status, 401);
  assert.equal((await call("/api/admin/posts", "POST", {}, false)).status, 401);
  assert.equal(
    (
      await call(
        "/api/auth/login",
        "POST",
        { email: "admin@gmail.com", password: "incorrect" },
        false,
      )
    ).status,
    401,
  );
  const login = await call(
    "/api/auth/login",
    "POST",
    { email: "admin@gmail.com", password },
    false,
  );
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Strict/i);
  cookie = setCookie.split(";")[0];
  console.log("PASS: server authentication, protected endpoints and cookie flags");
  const slug = "integration-" + Date.now();
  const payload = {
    title: "Publishing integration test",
    slug,
    excerpt: "Temporary verification article",
    content:
      '<h1>Heading one</h1><h2>Heading two</h2><h3>Heading three</h3><h4>Heading four</h4><h5>Heading five</h5><h6>Heading six</h6><p><strong>Bold content</strong> <em>Italic content</em> <u>Underlined</u></p><ul><li>List item</li></ul><table><tbody><tr><td><p>Table cell</p></td></tr></tbody></table><script>alert("attack")</script><p onclick="alert(1)">Safe paragraph</p><a href="javascript:alert(1)">Unsafe link</a>',
    featuredImage: "/images/gallery-6.webp",
    imageAlt: "Test image",
    status: "draft",
    metaTitle: "Integration SEO title",
    metaDescription: "Integration SEO description",
    noIndex: false,
    noFollow: false,
  };
  const created = await json(await call("/api/admin/posts", "POST", payload));
  id = created.id;
  const listing = await json(await call("/api/admin/posts"));
  const saved = listing.find((post) => post.id === id);
  assert.equal(saved.status, "draft");
  assert.ok(!saved.content.includes("<script"));
  assert.ok(!saved.content.includes("onclick"));
  assert.ok(!saved.content.includes("javascript:"));
  for (let level = 1; level <= 6; level++) assert.ok(saved.content.includes(`<h${level}>`));
  const draft = await call("/blogs/" + slug);
  const draftHtml = await draft.text();
  assert.ok([200, 404].includes(draft.status));
  assert.ok(!draftHtml.includes(payload.title));
  assert.ok(draftHtml.includes("noindex"));
  assert.ok(!(await (await call("/sitemap.xml")).text()).includes(slug));
  assert.equal((await call("/api/admin/posts", "POST", payload)).status, 409);
  assert.equal(
    (await call("/api/admin/posts", "POST", { ...payload, slug: "different", status: "invalid" }))
      .status,
    400,
  );
  assert.equal(
    (await call("/api/admin/posts/" + id, "PUT", payload, true, "https://untrusted.example"))
      .status,
    403,
  );
  console.log(
    "PASS: drafts private, H1-H6 preserved, XSS stripped, duplicate/invalid/CSRF requests rejected",
  );
  payload.status = "published";
  await json(await call("/api/admin/posts/" + id, "PUT", payload));
  let article = await call("/blogs/" + slug);
  assert.equal(article.status, 200);
  let html = await article.text();
  assert.ok(html.includes("<strong>Bold content</strong>"));
  assert.ok(html.includes("Integration SEO title"));
  assert.ok((await (await call("/blogs")).text()).includes(slug));
  assert.ok((await (await call("/sitemap.xml")).text()).includes(slug));
  payload.title = "Updated integration title";
  payload.metaTitle = "Updated integration SEO";
  await json(await call("/api/admin/posts/" + id, "PUT", payload));
  html = await (await call("/blogs/" + slug)).text();
  assert.ok(html.includes(payload.title));
  assert.ok(html.includes(payload.metaTitle));
  payload.noIndex = true;
  await json(await call("/api/admin/posts/" + id, "PUT", payload));
  assert.ok(!(await (await call("/sitemap.xml")).text()).includes(slug));
  html = await (await call("/blogs/" + slug)).text();
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  console.log("PASS: publish visible immediately, edits and SEO applied, sitemap/noindex updated");
  const allSeo = await json(await call("/api/admin/seo"));
  oldSeo = allSeo.find((item) => item.pagePath === "/blogs") || {
    pagePath: "/blogs",
    metaTitle: "",
    metaDescription: "",
    canonicalUrl: "",
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    noIndex: false,
    noFollow: false,
  };
  await json(
    await call("/api/admin/seo", "PUT", { ...oldSeo, metaTitle: "Page SEO integration test" }),
  );
  assert.ok((await (await call("/blogs")).text()).includes("Page SEO integration test"));
  await json(await call("/api/admin/seo", "PUT", oldSeo));
  oldSeo = undefined;
  const invalidForm = new FormData();
  invalidForm.set("file", new Blob(["<script>bad</script>"], { type: "image/png" }), "fake.png");
  assert.equal(
    (
      await fetch(base + "/api/admin/uploads", {
        method: "POST",
        headers: { Cookie: cookie, Origin: base },
        body: invalidForm,
      })
    ).status,
    400,
  );
  const image = await sharp({
    create: { width: 20, height: 20, channels: 3, background: "#ccbbaa" },
  })
    .png()
    .toBuffer();
  const form = new FormData();
  form.set("file", new Blob([image], { type: "image/png" }), "test.png");
  const uploaded = await json(
    await fetch(base + "/api/admin/uploads", {
      method: "POST",
      headers: { Cookie: cookie, Origin: base },
      body: form,
    }),
  );
  uploadPath = uploaded.url;
  const media = await call(uploadPath);
  assert.equal(media.status, 200);
  assert.equal(media.headers.get("content-type"), "image/webp");
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  const [rows] = await connection.execute("SELECT id FROM seo_management WHERE blog_id=?", [id]);
  assert.equal(rows.length, 1);
  const [tables] = await connection.execute("SHOW TABLES");
  assert.deepEqual(tables.map((row) => Object.values(row)[0]).sort(), ["blog", "seo_management"]);
  const [privileges] = await connection.execute(
    "SELECT PRIVILEGE_TYPE FROM information_schema.SCHEMA_PRIVILEGES WHERE TABLE_SCHEMA='charlie'",
  );
  assert.deepEqual(privileges.map((row) => row.PRIVILEGE_TYPE).sort(), [
    "DELETE",
    "INSERT",
    "SELECT",
    "UPDATE",
  ]);
  await json(await call("/api/admin/posts/" + id, "DELETE"));
  const [after] = await connection.execute("SELECT id FROM seo_management WHERE blog_id=?", [id]);
  assert.equal(after.length, 0);
  await connection.end();
  id = undefined;
  assert.ok(!(await (await call("/blogs/" + slug)).text()).includes(payload.title));
  console.log("PASS: page SEO, safe image processing, persistent SQL records, delete and cascade");
  await json(await call("/api/auth/logout", "POST", {}));
  cookie = "";
  assert.equal((await call("/api/admin/posts")).status, 401);
  console.log("PASS: logout; all integration checks passed");
})()
  .catch((error) => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (id) await call("/api/admin/posts/" + id, "DELETE").catch(() => {});
    if (oldSeo) await call("/api/admin/seo", "PUT", oldSeo).catch(() => {});
    if (uploadPath) fs.rmSync(".local-uploads/" + uploadPath.split("/").pop(), { force: true });
  });
