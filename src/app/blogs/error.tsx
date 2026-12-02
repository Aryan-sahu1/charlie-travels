"use client";
export default function BlogError({ reset }: { reset: () => void }) {
  return (
    <main id="main-content" className="journal-loading">
      <h1>Stories are taking a little longer.</h1>
      <p>Please try again in a moment.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
