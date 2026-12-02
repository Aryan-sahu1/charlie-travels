"use client";
export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <section className="studio-empty">
      <i className="bi bi-exclamation-circle" />
      <h1>We could not load this screen.</h1>
      <p>Your saved articles are safe. Please try again.</p>
      <button type="button" className="content-primary" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
