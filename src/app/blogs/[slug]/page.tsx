import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogCard from "@/components/blog/BlogCard";
import ArticleTools from "@/components/blog/ArticleTools";
import BookingLink from "@/components/ui/BookingLink";
import { getPublishedPost, getPublishedPosts } from "@/lib/content";
import { postDate, postMinutes, toPostCard } from "@/lib/content-types";
import { seoMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import "@/styles/home.css";
import "@/styles/blog.css";

type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() {
  return (await getPublishedPosts()).map((post) => ({ slug: post.slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPublishedPost((await params).slug);
  if (!post) notFound();
  const metadata = seoMetadata(post, {
    title: post.title,
    description: post.excerpt,
    path: `/blogs/${post.slug}`,
    image: post.featuredImage,
  });
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: post.publishedAt || undefined,
      modifiedTime: post.updatedAt,
      authors: ["Charlie Travels & Cargo"],
    },
  };
}
export default function BlogDetailPage({ params }: Props) {
  return (
    <main id="main-content" className="home-page journal-page journal-detail">
      <nav
        className="journal-breadcrumb site-container journal-detail-navigation"
        aria-label="Breadcrumb"
      >
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/blogs">Blogs</Link>
        <span>/</span>
        <span aria-current="page">Article</span>
      </nav>
      <Suspense fallback={<ArticleSkeleton />}>
        <ArticleContent params={params} />
      </Suspense>
    </main>
  );
}

function ArticleSkeleton() {
  return (
    <div className="site-container journal-article-skeleton" role="status" aria-busy="true">
      <span className="section-eyebrow">THE CHARLIE JOURNAL</span>
      <div className="journal-skeleton-title" aria-hidden="true" />
      <div className="journal-skeleton-deck" aria-hidden="true" />
      <p>Loading article...</p>
      <div className="journal-skeleton-cover" aria-hidden="true" />
    </div>
  );
}

async function ArticleContent({ params }: Props) {
  const post = await getPublishedPost((await params).slug);
  if (!post) notFound();
  const related = (await getPublishedPosts()).filter((item) => item.id !== post.id).slice(0, 3);
  const url = new URL(`/blogs/${post.slug}`, siteUrl).href;
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    image: new URL(post.featuredImage, siteUrl).href,
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: "Charlie Travels & Cargo", url: siteUrl.href },
    publisher: { "@type": "Organization", name: "Charlie Travels & Cargo", url: siteUrl.href },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <header className="journal-article-header site-container">
        <span className="journal-category">THE CHARLIE JOURNAL</span>
        <h1>{post.title}</h1>
        <p className="journal-article-deck">{post.excerpt}</p>
        <div className="journal-article-byline">
          <div className="journal-author">
            <span>CT</span>
            <div>
              <strong>Charlie Travels &amp; Cargo</strong>
              <small>From our team to your next trip</small>
            </div>
          </div>
          <div className="journal-meta">
            <time dateTime={post.publishedAt || undefined}>{postDate(post.publishedAt)}</time>
            <span>
              <i className="bi bi-clock" /> {postMinutes(post)} min read
            </span>
          </div>
        </div>
      </header>
      <figure className="journal-cover site-container">
        <div>
          <Image
            src={post.featuredImage}
            alt={post.imageAlt}
            fill
            priority
            unoptimized
            sizes="100vw"
          />
        </div>
        {post.imageAlt && <figcaption>{post.imageAlt}</figcaption>}
      </figure>
      <div className="site-container journal-article-layout">
        <aside className="journal-sidebar">
          <div className="journal-sidebar-sticky">
            <span className="section-eyebrow">GOOD READS. BETTER JOURNEYS.</span>
            <div className="journal-sidebar-help">
              <i className="bi bi-chat-dots" />
              <h2>A question of your own?</h2>
              <p>Our team is a message away.</p>
              <BookingLink>Let&apos;s talk</BookingLink>
            </div>
            <Link href="/blogs" className="journal-back">
              Browse all stories
            </Link>
          </div>
        </aside>
        <article id="article-body" className="journal-article-body">
          <div
            className="rich-content published-content"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
          <div className="journal-article-footer">
            <span className="journal-category">THE JOURNAL</span>
            <ArticleTools title={post.title} url={url} />
          </div>
          <div className="journal-author-box">
            <span className="journal-author-monogram">CT</span>
            <div>
              <span className="section-eyebrow">WRITTEN BY</span>
              <h2>Charlie Travels &amp; Cargo</h2>
              <p>Practical advice from your Delhi bus travel and parcel team.</p>
              <Link href="/about-us">Meet the team</Link>
            </div>
          </div>
        </article>
      </div>
      {related.length > 0 && (
        <section className="home-section journal-related">
          <div className="site-container">
            <div className="journal-related-heading">
              <div>
                <span className="section-eyebrow">KEEP EXPLORING</span>
                <h2>More for the road ahead.</h2>
              </div>
              <Link href="/blogs">View all stories</Link>
            </div>
            <div className="journal-grid">
              {related.map((item) => (
                <BlogCard key={item.id} post={toPostCard(item)} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
