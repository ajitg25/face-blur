import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatBlogDate, type BlogPost } from "@/lib/blog";
import { cn } from "@/lib/utils";

interface BlogCardProps {
  post: BlogPost;
  featured?: boolean;
}

/** Shared article preview card used on /blog, related guides, and the home page. */
export function BlogCard({ post, featured = false }: BlogCardProps) {
  return (
    <article
      className={cn(
        "group flex h-full flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-ring/60",
        featured && "sm:p-8"
      )}
    >
      <div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
          <Badge variant="secondary" className="font-medium">
            {post.category}
          </Badge>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" />
            {post.readingTime}
          </span>
          <span aria-hidden>·</span>
          <time dateTime={post.publishedAt}>
            {formatBlogDate(post.publishedAt)}
          </time>
        </div>

        <h3
          className={cn(
            "mt-4 font-heading font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary",
            featured ? "text-2xl sm:text-3xl" : "text-xl"
          )}
        >
          <Link href={`/blog/${post.slug}`} className="focus:outline-none">
            {post.title}
          </Link>
        </h3>

        <p
          className={cn(
            "mt-2.5 text-pretty text-muted-foreground",
            featured ? "text-base leading-7" : "text-[15px] leading-6"
          )}
        >
          {post.description}
        </p>
      </div>

      <div className="mt-6 pt-4 border-t border-border/60">
        <Link
          href={`/blog/${post.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors group-hover:text-primary"
        >
          <span>Read guide</span>
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}
