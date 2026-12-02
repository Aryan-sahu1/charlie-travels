// Local integration checks: creates and deletes only its own draft fixture.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = process.env.TEST_URL || "http://localhost:3000";
let cookie = "";
let id;
async function call(path, method = "GET", body, authenticated = true, origin = base) {
  return fetch(base + path, {
    method,
    redirect: "manual",
    headers: {
      ...(authenticated && cookie ? { Cookie: cookie } : {}),
      ...(method !== "GET" ? { Origin: origin } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}
async function json(response) {
  const value = await response.json();
  assert.ok(response.ok, JSON.stringify(value));
  return value;
}
function redirected(response, html, destination) {
  return (
    ([307, 308].includes(response.status) && response.headers.get("location") === destination) ||
    (html.includes("NEXT_REDIRECT") && html.includes(destination))
  );
}
(async () => {
  for (const path of [
    "/dashboard/blogs",
    "/dashboard/blogs/new",
    "/dashboard/seo",
    "/dashboard/seo/pages/home",
    "/dashboard/blogs/1/edit",
    "/dashboard/seo/blogs/1",
  ]) {
    const response = await call(path, "GET", null, false);
    const html = await response.text();
    assert.ok(redirected(response, html, "/login"), `Unprotected route: ${path}`);
  }
  assert.equal((await call("/api/admin/seo/blogs/1", "PUT", {}, false)).status, 401);
  const credentials = fs.readFileSync(".local-backups/admin-access.txt", "utf8");
  const password = credentials.match(/^Password: (.+)$/m)[1];
  const login = await call(
    "/api/auth/login",
    "POST",
    { email: "admin@gmail.com", password },
    false,
  );
  assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie").split(";")[0];
  const slug = "route-check-" + Date.now();
  const marker = "PRIVATE_ROUTE_TEST_BODY_" + Date.now();
  const payload = {
    title: "Dashboard route test " + Date.now(),
    slug,
    content: `<h2>${marker}</h2><p>Route verification content.</p>`,
    excerpt: "Temporary route fixture",
    featuredImage: "/images/gallery-6.webp",
    imageAlt: "Route fixture",
    status: "draft",
    metaTitle: "Route SEO title",
    metaDescription: "Route description",
    noIndex: false,
    noFollow: false,
  };
  id = (await json(await call("/api/admin/posts", "POST", payload))).id;
  const root = await call("/dashboard");
  assert.ok(redirected(root, await root.text(), "/dashboard/blogs"));
  const list = await call("/dashboard/blogs");
  assert.equal(list.status, 200);
  const listHtml = await list.text();
  assert.ok(listHtml.includes(payload.title));
  assert.ok(!listHtml.includes(marker), "Listing leaked full article content");
  assert.ok(listHtml.includes(`/dashboard/blogs/${id}/edit`));
  assert.ok(listHtml.includes("/dashboard/blogs/new"));
  assert.ok(listHtml.includes("/dashboard/seo"));
  const paths = [
    ["/dashboard/blogs/new", "Create a new article"],
    [`/dashboard/blogs/${id}/edit`, payload.title],
    ["/dashboard/seo", "Website pages"],
    ["/dashboard/seo/pages/home", "Search &amp; sharing settings"],
    [`/dashboard/seo/blogs/${id}`, payload.title],
  ];
  for (const [path, expected] of paths) {
    const response = await call(path);
    assert.equal(response.status, 200, `Failed direct URL: ${path}`);
    const html = await response.text();
    assert.ok(html.includes(expected), `Missing content: ${path}`);
    if (path.includes("/seo/"))
      assert.ok(!html.includes(marker), "SEO page unnecessarily loaded article body");
  }
  const refreshed = await call(`/dashboard/blogs/${id}/edit`);
  assert.ok((await refreshed.text()).includes(payload.title));
  const filtered = await call("/dashboard/blogs?status=draft&q=" + encodeURIComponent(slug));
  assert.ok((await filtered.text()).includes(payload.title));
  const published = await call("/dashboard/blogs?status=published&q=" + encodeURIComponent(slug));
  assert.ok(!(await published.text()).includes(payload.title));
  const invalid = await call("/dashboard/blogs/invalid/edit");
  assert.ok((await invalid.text()).includes("This item could not be found."));
  const duplicateQuery = await call("/dashboard/blogs?q=one&q=two&page=999999");
  assert.equal(duplicateQuery.status, 200);
  console.log(
    "PASS: protected deep links, dashboard redirect, create/edit/SEO routes, refresh and URL filters",
  );
  const seoUpdate = {
    metaTitle: "Updated route-only SEO",
    metaDescription: "Updated SEO without touching content",
    noIndex: true,
    noFollow: false,
  };
  assert.equal(
    (await call(`/api/admin/seo/blogs/${id}`, "PUT", seoUpdate, true, "https://untrusted.example"))
      .status,
    403,
  );
  await json(await call(`/api/admin/seo/blogs/${id}`, "PUT", seoUpdate));
  const posts = await json(await call("/api/admin/posts"));
  const saved = posts.find((post) => post.id === id);
  assert.equal(saved.metaTitle, seoUpdate.metaTitle);
  assert.equal(saved.noIndex, true);
  assert.equal(saved.title, payload.title);
  assert.ok(saved.content.includes(marker));
  assert.equal(saved.status, "draft");
  console.log(
    "PASS: dedicated SEO endpoint updates only SEO; article content and publication status preserved",
  );
})()
  .catch((error) => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (id) await call(`/api/admin/posts/${id}`, "DELETE").catch(() => {});
    if (cookie) await call("/api/auth/logout", "POST", {}).catch(() => {});
  });
