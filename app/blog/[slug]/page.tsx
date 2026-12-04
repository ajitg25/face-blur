import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Lock } from "lucide-react";

import { BlogArticleContent } from "@/components/blog/BlogArticleContent";
import { BlogCard } from "@/components/blog/BlogCard";
import { FaqSection } from "@/components/landing/Faq";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import {
  createArticleSchema,
  createBreadcrumbSchema,
  createFaqSchema,
  JsonLd,
} from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  formatBlogDate,
  getAllBlogPosts,
  getArticleHeadings,
  getBlogPostBySlug,
  getRelatedBlogPosts,
  SITE_URL,
} from "@/lib/blog";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: "Article not found",
    };
  }

  const canonicalPath = `/blog/${post.slug}`;

  return {
    title: post.title,
    description: post.description,
    keywords: [...post.keywords],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      url: canonicalPath,
      title: `${post.title} · Maskit`,
      description: post.description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      section: post.category,
      tags: [...post.keywords],
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.title} · Maskit`,
      description: post.description,
    },
  };
}

function BlogArticleSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-3xl space-y-4">
        <div className="h-5 w-48 animate-pulse rounded bg-muted" />
        <div className="h-11 w-full animate-pulse rounded-lg bg-muted" />
        <div className="h-6 w-5/6 animate-pulse rounded bg-muted" />
      </div>
      <div className="mt-12 max-w-3xl space-y-4">
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-muted" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

async function BlogArticleBody({
  params,
}: Pick<PageProps<"/blog/[slug]">, "params">) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const headings = getArticleHeadings(post);
  const relatedPosts = getRelatedBlogPosts(post.slug, post.category, 3);
  const articleUrl = `${SITE_URL}/blog/${post.slug}`;

  const articleSchema = createArticleSchema({
    headline: post.title,
    description: post.description,
    url: articleUrl,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    image: `${articleUrl}/opengraph-image`,
    keywords: post.keywords,
    section: post.category,
  });

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", item: SITE_URL },
    { name: "Blog", item: `${SITE_URL}/blog` },
    { name: post.title, item: articleUrl },
  ]);

  const faqSchema =
    post.faqs.length > 0 ? createFaqSchema(post.faqs) : undefined;

  return (
    <>
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />
      {faqSchema ? <JsonLd data={faqSchema} /> : null}

      <article>
        <header className="relative overflow-hidden border-b border-border/70">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-accent/60 via-background to-background"
          />
          <div className="relative mx-auto w-full max-w-6xl px-4 pt-12 pb-12 sm:px-6 sm:pt-16 sm:pb-14">
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
            >
              <Link
                href="/"
                className="transition-colors hover:text-foreground"
              >
                Home
              </Link>
              <span aria-hidden>/</span>
              <Link
                href="/blog"
                className="transition-colors hover:text-foreground"
              >
                Blog
              </Link>
              <span aria-hidden>/</span>
              <span className="truncate font-medium text-foreground">
                {post.category}
              </span>
            </nav>

            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <Badge variant="secondary" className="font-medium">
                  {post.category}
                </Badge>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-4" />
                  {post.readingTime}
                </span>
                <span aria-hidden>·</span>
                <span>
                  Published{" "}
                  <time dateTime={post.publishedAt}>
                    {formatBlogDate(post.publishedAt)}
                  </time>
                </span>
                {post.updatedAt !== post.publishedAt ? (
                  <>
                    <span aria-hidden>·</span>
                    <span>
                      Updated{" "}
                      <time dateTime={post.updatedAt}>
                        {formatBlogDate(post.updatedAt)}
                      </time>
                    </span>
                  </>
                ) : null}
              </div>

              <h1 className="mt-5 text-balance font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
                {post.title}
              </h1>

              <p className="mt-4 text-pretty text-lg leading-8 text-muted-foreground sm:text-xl">
                {post.description}
              </p>
            </div>
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
          <div className="min-w-0">
            <BlogArticleContent blocks={post.blocks} />

            <div className="mt-12 rounded-2xl border border-border bg-primary p-6 text-primary-foreground shadow-sm sm:p-8">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-primary-foreground/75 uppercase">
                <Lock className="size-3.5" />
                <span>100% On-Device Processing</span>
              </div>
              <h2 className="mt-2.5 text-balance font-heading text-2xl font-semibold tracking-tight">
                {post.cta.title}
              </h2>
              <p className="mt-2 text-pretty text-base text-primary-foreground/80">
                {post.cta.description}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href={post.cta.href}
                  className={cn(
                    buttonVariants({ variant: "secondary", size: "lg" }),
                    "h-11 px-5 text-sm sm:text-base"
                  )}
                >
                  <span>{post.cta.label}</span>
                  <ArrowRight className="ml-1.5 size-4" />
                </Link>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium text-primary-foreground/85 transition-colors hover:text-primary-foreground"
                >
                  <ArrowLeft className="size-4" />
                  <span>All privacy guides</span>
                </Link>
              </div>
            </div>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-6">
              {headings.length > 0 ? (
                <nav
                  aria-label="Table of contents"
                  className="rounded-xl border border-border bg-card p-5 shadow-xs"
                >
                  <p className="font-heading text-sm font-semibold text-foreground">
                    In this guide
                  </p>
                  <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                    {headings.map((heading) => (
                      <li key={heading.id}>
                        <a
                          href={`#${heading.id}`}
                          className="block leading-snug transition-colors hover:text-foreground"
                        >
                          {heading.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}

              <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
                <p className="font-heading text-sm font-semibold text-foreground">
                  Try Maskit in your browser
                </p>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  Blur, pixelate, or emoji-cover faces locally. Zero server
                  uploads, free forever.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Link
                    href="/#upload"
                    className={cn(
                      buttonVariants({ size: "default" }),
                      "w-full justify-center"
                    )}
                  >
                    Mask a photo
                  </Link>
                  <Link
                    href="/video"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "default" }),
                      "w-full justify-center"
                    )}
                  >
                    Blur faces in video
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </article>

      {post.faqs.length > 0 ? (
        <FaqSection
          id="article-faq"
          title="Quick answers"
          subtitle="Common questions related to this privacy guide."
          items={post.faqs}
        />
      ) : null}

      <section className="border-t border-border/70 bg-card/30">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Related privacy guides
            </h2>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <span>View all</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {relatedPosts.map((related) => (
              <BlogCard key={related.slug} post={related} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default function BlogArticlePage({
  params,
}: PageProps<"/blog/[slug]">) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<BlogArticleSkeleton />}>
          <BlogArticleBody params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
