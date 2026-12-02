"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { demoSessionKey } from "@/components/login/LoginForm";
import { blogPosts } from "@/data/blog";

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
};
const storageKey = "charlie-content-workspace-v1";
const initialPosts: Post[] = blogPosts.map((post) => ({
  id: post.slug,
  title: post.title,
  slug: post.slug,
  excerpt: post.excerpt,
  content: post.sections
    .map((section) =>
      [section.title, ...section.paragraphs, ...(section.checklist ?? [])].join("\n\n"),
    )
    .join("\n\n"),
  metaTitle: post.title,
  metaDescription: post.excerpt,
}));
const emptyPost: Post = {
  id: "",
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  metaTitle: "",
  metaDescription: "",
};
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("demo-session-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("demo-session-change", onChange);
  };
}
function getSession() {
  return sessionStorage.getItem(demoSessionKey) === "true";
}

export default function DashboardGate() {
  const router = useRouter();
  const hasAccess = useSyncExternalStore(subscribe, getSession, () => false);
  const [active, setActive] = useState("Blog posts");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [posts, setPosts] = useState(initialPosts);
  const [editing, setEditing] = useState<Post | null>(null);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!hasAccess) router.replace("/login");
  }, [hasAccess, router]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (
            !Array.isArray(parsed) ||
            !parsed.every(
              (post) =>
                post &&
                ["id", "title", "slug", "excerpt", "content", "metaTitle", "metaDescription"].every(
                  (key) => typeof post[key] === "string",
                ),
            )
          )
            throw new Error("Invalid saved content");
          setPosts(parsed);
        }
        setReady(true);
      } catch {
        setMessage(
          "Saved content could not be loaded. Browser storage must be available to save changes.",
        );
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function persist(next: Post[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setPosts(next);
      setMessage("Saved in this browser. Live publishing is not connected yet.");
      return true;
    } catch {
      setMessage("Could not save. Please check browser storage and try again.");
      return false;
    }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || !ready) return;
    const slug = editing.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!slug || !editing.title.trim() || !editing.content.trim()) {
      setMessage("Please enter a title, valid URL slug and article content.");
      return;
    }
    if (posts.some((post) => post.slug === slug && post.id !== editing.id)) {
      setMessage("This URL slug is already in use. Choose another slug.");
      return;
    }
    const next = {
      ...editing,
      title: editing.title.trim(),
      slug,
      id: editing.id || crypto.randomUUID(),
    };
    if (
      persist(
        editing.id ? posts.map((post) => (post.id === editing.id ? next : post)) : [next, ...posts],
      )
    )
      setEditing(null);
  }
  function field(key: keyof Post, value: string) {
    setEditing((post) => (post ? { ...post, [key]: value } : post));
  }
  function navigate(section: string) {
    setActive(section);
    setEditing(null);
    setMessage("");
    setMobileOpen(false);
  }

  if (!hasAccess)
    return (
      <main className="admin-loading" id="main-content" aria-busy="true">
        <p>Opening your dashboard...</p>
      </main>
    );

  return (
    <main className="admin-app" id="main-content">
      {mobileOpen && (
        <button
          className="admin-sidebar-backdrop"
          aria-label="Close dashboard menu"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`admin-sidebar${mobileOpen ? " is-open" : ""}`}>
        <Link href="/dashboard" className="admin-brand" onClick={() => navigate("Blog posts")}>
          <span className="admin-brand-mark">
            <i className="bi bi-compass-fill" />
          </span>
          <span>
            CHARLIE<small>TRAVELS &amp; CARGO</small>
          </span>
        </Link>
        <div className="admin-sidebar-label">CONTENT WORKSPACE</div>
        {[
          { title: "Blog posts", icon: "journal-text" },
          { title: "SEO management", icon: "search" },
        ].map((item) => (
          <button
            key={item.title}
            type="button"
            className={`admin-menu-link${active === item.title ? " is-active" : ""}`}
            onClick={() => navigate(item.title)}
          >
            <i className={`bi bi-${item.icon}`} aria-hidden="true" />
            <span>{item.title}</span>
          </button>
        ))}
        <div className="admin-sidebar-bottom">
          <button
            type="button"
            className="admin-signout"
            onClick={() => {
              sessionStorage.removeItem(demoSessionKey);
              window.dispatchEvent(new Event("demo-session-change"));
              router.replace("/login");
            }}
          >
            <i className="bi bi-box-arrow-left" /> Sign out
          </button>
          <Link href="/" className="admin-site-link">
            <i className="bi bi-arrow-up-right" /> View website
          </Link>
        </div>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-mobile-toggle"
            aria-label="Open dashboard menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <i className="bi bi-list" />
          </button>
          <div className="admin-breadcrumb">
            <span>Workspace</span>
            <i className="bi bi-chevron-right" />
            <strong>{active}</strong>
          </div>
          <div className="admin-user">
            <span className="admin-avatar">A</span>
            <span>
              <strong>Admin</strong>
              <small>Content manager</small>
            </span>
          </div>
        </header>
        <div className="admin-content content-workspace">
          <div className="admin-page-heading">
            <div>
              <span className="admin-eyebrow">CHARLIE CONTENT STUDIO</span>
              <h1>{active}</h1>
              <p>
                {active === "Blog posts"
                  ? "Write, edit and organize your blog articles."
                  : "Manage blog titles, descriptions and search previews."}
              </p>
            </div>
            {!editing && active === "Blog posts" && (
              <button
                type="button"
                className="content-primary"
                disabled={!ready}
                onClick={() => {
                  setEditing({ ...emptyPost });
                  setMessage("");
                }}
              >
                <i className="bi bi-plus-lg" /> New post
              </button>
            )}
          </div>
          <div className="admin-demo-notice">
            <i className="bi bi-info-circle" />
            <span>
              Demo workspace: changes are saved only in this browser. Website publishing and live
              SEO updates require a connected backend.
            </span>
          </div>
          {message && (
            <p className="content-message" role="status">
              {message}
            </p>
          )}
          {editing ? (
            <form className="content-panel content-editor" onSubmit={save}>
              <div className="content-panel-title">
                <h2>{editing.id ? "Edit article" : "New article"}</h2>
                <button
                  type="button"
                  className="content-secondary"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
              </div>
              <label>
                Post title
                <input
                  required
                  value={editing.title}
                  onChange={(event) => field("title", event.target.value)}
                />
              </label>
              <label>
                URL slug
                <input
                  required
                  value={editing.slug}
                  placeholder="your-blog-post"
                  onChange={(event) => field("slug", event.target.value)}
                />
              </label>
              <label>
                Excerpt
                <textarea
                  rows={2}
                  value={editing.excerpt}
                  onChange={(event) => field("excerpt", event.target.value)}
                />
              </label>
              <label>
                Article content
                <textarea
                  required
                  rows={12}
                  value={editing.content}
                  onChange={(event) => field("content", event.target.value)}
                />
              </label>
              <h2>Search engine optimization</h2>
              <label>
                SEO title
                <input
                  value={editing.metaTitle}
                  onChange={(event) => field("metaTitle", event.target.value)}
                />
                <small>{editing.metaTitle.length} characters � Aim for 50�60</small>
              </label>
              <label>
                Meta description
                <textarea
                  rows={3}
                  value={editing.metaDescription}
                  onChange={(event) => field("metaDescription", event.target.value)}
                />
                <small>{editing.metaDescription.length} characters � Aim for 150�160</small>
              </label>
              <div className="content-preview">
                <small>SEARCH PREVIEW</small>
                <span>/blogs/{editing.slug || "your-blog-post"}</span>
                <h3>{editing.metaTitle || editing.title || "Your article title"}</h3>
                <p>
                  {editing.metaDescription ||
                    editing.excerpt ||
                    "Your article description will appear here."}
                </p>
              </div>
              <button type="submit" className="content-primary" disabled={!ready}>
                Save locally
              </button>
            </form>
          ) : (
            <section className="content-panel" aria-label={active}>
              <div className="content-panel-title">
                <h2>
                  {active === "Blog posts" ? "All articles" : "Blog SEO"}{" "}
                  <span>({posts.length})</span>
                </h2>
                <label className="content-search">
                  <span className="visually-hidden">Search articles</span>
                  <input
                    type="search"
                    placeholder="Search articles..."
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
              </div>
              <div className="content-articles">
                {posts
                  .filter((post) =>
                    `${post.title} ${post.slug}`.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((post) => (
                    <article className="content-article" key={post.id}>
                      <span className="content-article-icon">
                        <i
                          className={`bi bi-${active === "Blog posts" ? "file-earmark-text" : "search"}`}
                        />
                      </span>
                      <div>
                        <h3>
                          {active === "SEO management" ? post.metaTitle || post.title : post.title}
                        </h3>
                        <small>/blogs/{post.slug}</small>
                        <p>
                          {active === "SEO management"
                            ? post.metaDescription || "Add a meta description"
                            : post.excerpt || "No excerpt yet"}
                        </p>
                        <span className="content-local-label">Local working copy</span>
                      </div>
                      <button
                        type="button"
                        className="content-secondary"
                        onClick={() => {
                          setEditing({ ...post });
                          setMessage("");
                        }}
                      >
                        {active === "Blog posts" ? "Edit post" : "Edit SEO"}
                        <span className="visually-hidden">: {post.title}</span>
                      </button>
                    </article>
                  ))}
                {!posts.some((post) =>
                  `${post.title} ${post.slug}`.toLowerCase().includes(query.toLowerCase()),
                ) && <p className="content-empty">No articles found.</p>}
              </div>
            </section>
          )}
          <footer className="admin-content-footer">
            Charlie Travels &amp; Cargo <span>Blog &amp; SEO workspace</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
