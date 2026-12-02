import Link from "next/link";
export default function DashboardNotFound() {
  return (
    <section className="studio-empty">
      <i className="bi bi-file-earmark-x" />
      <h1>This item could not be found.</h1>
      <p>It may have been deleted, or the address is incorrect.</p>
      <Link href="/dashboard/blogs" className="content-primary">
        Back to blog posts
      </Link>
    </section>
  );
}
