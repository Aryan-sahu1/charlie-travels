"use client";
import { useState } from "react";
import BlogCard from "@/components/blog/BlogCard";
import type { PostCard } from "@/lib/content-types";
export default function BlogExplorer({ posts }: { posts: PostCard[] }) {
  const [query, setQuery] = useState("");
  const filtered = posts.filter((post) =>
    `${post.title} ${post.excerpt}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div id="stories" className="journal-explorer">
      <div className="journal-explorer-heading">
        <div>
          <span className="section-eyebrow">A LITTLE KNOW-HOW FOR THE ROAD</span>
          <h2>Find your next good read.</h2>
        </div>
        <label className="journal-search">
          <i className="bi bi-search" />
          <span className="visually-hidden">Search stories</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stories..."
          />
        </label>
      </div>
      <div className="journal-filter-row">
        <span className="section-eyebrow">ALL STORIES</span>
        <p role="status">
          {filtered.length} {filtered.length === 1 ? "story" : "stories"}
        </p>
      </div>
      {filtered.length ? (
        <div className="journal-grid">
          {filtered.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
        </div>
      ) : (
        <div className="journal-empty">
          <i className="bi bi-journal-text" />
          <h3>{posts.length ? "No stories found" : "New stories are on their way."}</h3>
          <p>
            {posts.length
              ? "Try another keyword."
              : "Check back soon for our latest travel stories and guides."}
          </p>
          {query && (
            <button type="button" className="home-button button-dark" onClick={() => setQuery("")}>
              Show all stories
            </button>
          )}
        </div>
      )}
    </div>
  );
}
