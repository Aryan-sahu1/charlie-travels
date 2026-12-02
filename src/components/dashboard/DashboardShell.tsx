"use client";
import { GuardContext } from "@/components/dashboard/editor-guard";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode, type MouseEvent } from "react";
import { adminRequest } from "@/lib/admin-client";

export default function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobile, setMobile] = useState(false);
  const [guard, setGuard] = useState({ dirty: false, busy: false });
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  useEffect(() => {
    if (!guard.dirty && !guard.busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [guard]);
  const seo = pathname.startsWith("/dashboard/seo");
  const section = seo ? "SEO management" : "Blog posts";
  const detail = pathname.endsWith("/new")
    ? "New article"
    : pathname.endsWith("/edit")
      ? "Edit article"
      : pathname.startsWith("/dashboard/seo/pages/")
        ? "Page SEO"
        : pathname.startsWith("/dashboard/seo/blogs/")
          ? "Article SEO"
          : null;
  function canLeave() {
    return !guard.busy && (!guard.dirty || window.confirm("Discard your unsaved changes?"));
  }
  function checkNavigation(event: MouseEvent<HTMLDivElement>) {
    const anchor = (event.target as HTMLElement).closest("a");
    if (
      !anchor ||
      anchor.target === "_blank" ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.button !== 0
    )
      return;
    if (new URL(anchor.href).origin === window.location.origin && !canLeave()) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  return (
    <GuardContext.Provider value={setGuard}>
      <div className="admin-app studio" onClickCapture={checkNavigation}>
        {mobile && (
          <button
            className="admin-sidebar-backdrop"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
        )}
        <aside className={`admin-sidebar${mobile ? " is-open" : ""}`}>
          <Link className="admin-brand" href="/dashboard/blogs" onClick={() => setMobile(false)}>
            <span className="admin-brand-mark">
              <i className="bi bi-compass-fill" />
            </span>
            <span>
              CHARLIE<small>CONTENT STUDIO</small>
            </span>
          </Link>
          <span className="admin-sidebar-label">WORKSPACE</span>
          <nav aria-label="Dashboard navigation">
            {[
              { href: "/dashboard/blogs", name: "Blog posts", icon: "journal-text", active: !seo },
              { href: "/dashboard/seo", name: "SEO management", icon: "search", active: seo },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`admin-menu-link${item.active ? " is-active" : ""}`}
                aria-current={item.active ? "page" : undefined}
                onClick={() => setMobile(false)}
              >
                <i className={`bi bi-${item.icon}`} aria-hidden="true" />
                {item.name}
                <i className="bi bi-chevron-right" />
              </Link>
            ))}
          </nav>
          <Link
            href="/dashboard/blogs/new"
            className="studio-sidebar-create"
            onClick={() => setMobile(false)}
          >
            <i className="bi bi-plus-lg" />
            Create new post
          </Link>
          <div className="studio-sidebar-context">
            <i className="bi bi-journal-bookmark" />
            <span>
              The Charlie Journal<small>Blogs &amp; website SEO</small>
            </span>
          </div>
          <div className="admin-sidebar-bottom">
            <Link href="/blogs" target="_blank" className="admin-site-link">
              <i className="bi bi-arrow-up-right" />
              View website
            </Link>
            <button
              type="button"
              className="admin-signout"
              disabled={signingOut || guard.busy}
              onClick={async () => {
                if (!canLeave()) return;
                setSigningOut(true);
                try {
                  await adminRequest("/api/auth/logout", "POST", {});
                  setGuard({ dirty: false, busy: false });
                  router.replace("/login");
                  router.refresh();
                } catch {
                  setError("Could not sign out. Please try again.");
                  setSigningOut(false);
                }
              }}
            >
              <i className="bi bi-box-arrow-left" />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </aside>
        <div className="admin-main">
          <header className="admin-topbar">
            <button
              type="button"
              className="admin-mobile-toggle"
              aria-label="Open dashboard navigation"
              aria-expanded={mobile}
              onClick={() => setMobile(true)}
            >
              <i className="bi bi-list" />
            </button>
            <nav className="admin-breadcrumb" aria-label="Dashboard breadcrumb">
              <Link href="/dashboard/blogs">Workspace</Link>
              <i className="bi bi-chevron-right" />
              <Link
                href={seo ? "/dashboard/seo" : "/dashboard/blogs"}
                aria-current={!detail ? "page" : undefined}
              >
                {section}
              </Link>
              {detail && (
                <>
                  <i className="bi bi-chevron-right" />
                  <strong>{detail}</strong>
                </>
              )}
            </nav>
            <div className="studio-top-right">
              <Link href="/blogs" target="_blank" className="studio-top-site">
                Open website
                <i className="bi bi-arrow-up-right" />
              </Link>
              <span className="admin-avatar" aria-label="Administrator">
                A
              </span>
            </div>
          </header>
          <main id="main-content" className="admin-content studio-content">
            {error && (
              <p className="studio-message is-error" role="alert">
                {error}
              </p>
            )}
            {children}
            <footer className="admin-content-footer">
              <span>Charlie Travels &amp; Cargo</span>
              <span>Content workspace</span>
            </footer>
          </main>
        </div>
      </div>
    </GuardContext.Provider>
  );
}
