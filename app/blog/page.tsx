import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { BlogIndexClient } from "@/components/blog/BlogIndexClient";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { createBreadcrumbSchema, JsonLd } from "@/components/seo/JsonLd";
import { getAllBlogPosts, getBlogCategories, SITE_URL } from "@/lib/blog";

const BLOG_TITLE = "Privacy & Photo Security Blog";
const BLOG_DESCRIPTION =
  "Practical guides on blurring faces for social media, stripping EXIF GPS metadata, stopping AI scraping, and editing photos and videos 100% locally in your browser.";

export const metadata: Metadata = {
  title: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    type: "website",
    url: "/blog",
    title: `${BLOG_TITLE} · Maskit`,
    description: BLOG_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BLOG_TITLE} · Maskit`,
    description: BLOG_DESCRIPTION,
  },
};

const BLOG_BREADCRUMB_SCHEMA = createBreadcrumbSchema([
  { name: "Home", item: SITE_URL },
  { name: "Blog", item: `${SITE_URL}/blog` },
]);

export default function BlogIndexPage() {
  const posts = getAllBlogPosts();
  const categories = getBlogCategories();

  const blogCollectionSchema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${BLOG_TITLE} · Maskit`,
    url: `${SITE_URL}/blog`,
    description: BLOG_DESCRIPTION,
    publisher: {
      "@type": "Organization",
      name: "Maskit",
      url: SITE_URL,
    },
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      url: `${SITE_URL}/blog/${post.slug}`,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
    })),
  };

  return (
    <>
      <JsonLd data={BLOG_BREADCRUMB_SCHEMA} />
      <JsonLd data={blogCollectionSchema} />

      <div className="flex min-h-dvh flex-col bg-background">
        <Navbar />
        <main className="flex-1">
          <section className="relative overflow-hidden border-b border-border/70">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-accent/60 via-background to-background"
            />
            <div className="relative mx-auto w-full max-w-6xl px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16">
              <nav
                aria-label="Breadcrumb"
                className="mb-6 flex items-center gap-2 text-sm text-muted-foreground"
              >
                <Link href="/" className="transition-colors hover:text-foreground">
                  Home
                </Link>
                <span aria-hidden>/</span>
                <span className="font-medium text-foreground">Blog</span>
              </nav>

              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium text-muted-foreground shadow-xs">
                <ShieldCheck className="size-4 text-primary" />
                Privacy &amp; Media Security Guides
              </p>

              <h1 className="mt-5 max-w-3xl text-balance font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                Share photos &amp; videos without sacrificing privacy
              </h1>
              <p className="mt-4 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground">
                {BLOG_DESCRIPTION}
              </p>
            </div>
          </section>

          <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <BlogIndexClient posts={posts} categories={categories} />
          </section>

          <FinalCta />
        </main>
        <Footer />
      </div>
    </>
  );
}
