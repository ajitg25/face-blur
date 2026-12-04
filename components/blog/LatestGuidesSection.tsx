import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { getAllBlogPosts } from "@/lib/blog";
import { BlogCard } from "./BlogCard";

/** Homepage preview section linking visitors and crawlers to privacy guides. */
export function LatestGuidesSection() {
  const posts = getAllBlogPosts().slice(0, 3);

  return (
    <section
      id="guides"
      className="scroll-mt-20 border-t border-border/70 bg-card/30"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-medium tracking-wide text-primary uppercase">
              Privacy Guides
            </p>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Learn how to share safely online
            </h2>
            <p className="mt-3 text-pretty text-base text-muted-foreground sm:text-lg">
              Practical guides on social media face privacy, EXIF metadata removal,
              and why local browser redaction beats cloud uploads.
            </p>
          </div>

          <Link
            href="/blog"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-primary"
          >
            <span>Browse all guides</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
        </div>
      </div>
    </section>
  );
}
