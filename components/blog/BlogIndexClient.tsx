"use client";

import { useState } from "react";

import type { BlogCategory, BlogPost } from "@/lib/blog";
import { cn } from "@/lib/utils";
import { BlogCard } from "./BlogCard";

interface BlogIndexClientProps {
  posts: readonly BlogPost[];
  categories: readonly BlogCategory[];
}

/** Interactive category filter wrapping the crawlable blog article grid. */
export function BlogIndexClient({ posts, categories }: BlogIndexClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    BlogCategory | "All"
  >("All");

  const filteredPosts =
    selectedCategory === "All"
      ? posts
      : posts.filter((post) => post.category === selectedCategory);

  const featuredPost =
    selectedCategory === "All"
      ? filteredPosts.find((post) => post.featured)
      : undefined;

  const remainingPosts = featuredPost
    ? filteredPosts.filter((post) => post.slug !== featuredPost.slug)
    : filteredPosts;

  return (
    <div className="space-y-10">
      <div
        role="tablist"
        aria-label="Filter articles by topic"
        className="flex flex-wrap items-center gap-2"
      >
        {(["All", ...categories] as const).map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      {featuredPost ? <BlogCard post={featuredPost} featured /> : null}

      <div className="grid gap-6 md:grid-cols-2">
        {remainingPosts.map((post) => (
          <BlogCard key={post.slug} post={post} />
        ))}
      </div>
    </div>
  );
}
