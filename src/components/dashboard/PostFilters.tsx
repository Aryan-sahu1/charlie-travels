"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { postListUrl } from "@/lib/dashboard-url";

export default function PostFilters({
  base,
  status,
  query,
  counts,
}: {
  base: string;
  status: string;
  query: string;
  counts: { all: number; published: number; draft: number };
}) {
  const router = useRouter();
  const [search, setSearch] = useState(query);
  function submit(event: FormEvent) {
    event.preventDefault();
    router.push(postListUrl(base, { status, query: search.trim() }));
  }
  return (
    <div className="studio-panel-heading">
      <div className="studio-tabs" role="group" aria-label="Filter articles">
        {(["all", "published", "draft"] as const).map((value) => (
          <Link
            href={postListUrl(base, { status: value, query })}
            key={value}
            className={status === value ? "is-active" : ""}
            aria-current={status === value ? "page" : undefined}
          >
            {value === "all" ? "All posts" : value === "published" ? "Published" : "Drafts"}
            <span>{counts[value]}</span>
          </Link>
        ))}
      </div>
      <form className="studio-search" onSubmit={submit} role="search">
        <i className="bi bi-search" />
        <input
          type="search"
          aria-label="Search articles"
          maxLength={200}
          value={search}
          placeholder="Search articles..."
          onChange={(event) => setSearch(event.target.value)}
        />
        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setSearch("");
              router.push(postListUrl(base, { status }));
            }}
          >
            <i className="bi bi-x" />
          </button>
        )}
        <button type="submit" aria-label="Submit search">
          <i className="bi bi-arrow-right" />
        </button>
      </form>
    </div>
  );
}
