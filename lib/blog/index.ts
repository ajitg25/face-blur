import { isChatEnabled } from "@/lib/chat/flag";

import { CHAT_POSTS } from "./chat-posts";
import { ENGINEERING_POSTS } from "./engineering-posts";
import { HOWTO_POSTS } from "./howto-posts";
import { BLOG_POSTS as GUIDE_POSTS } from "./posts";
import type { BlogCategory, BlogPost } from "./types";

export type { BlogBlock, BlogCategory, BlogCta, BlogPost } from "./types";

export { SITE_URL } from "@/lib/site";

const BLOG_POSTS: readonly BlogPost[] = [
  ...GUIDE_POSTS,
  ...HOWTO_POSTS,
  ...ENGINEERING_POSTS,
  // Chat posts link to /chat, so they go away with CHAT_ENABLED=false.
  ...(isChatEnabled() ? CHAT_POSTS : []),
];

/** Returns all blog posts sorted newest first. */
export function getAllBlogPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );
}

/** Finds a single blog post by slug, or returns undefined if missing. */
export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

/** Returns unique categories present across published posts. */
export function getBlogCategories(): BlogCategory[] {
  const seen = new Set<BlogCategory>();
  for (const post of BLOG_POSTS) {
    seen.add(post.category);
  }
  return Array.from(seen);
}

/** Returns up to `limit` related posts, prioritizing same-category matches. */
export function getRelatedBlogPosts(
  currentSlug: string,
  category: BlogCategory,
  limit = 3
): BlogPost[] {
  const others = getAllBlogPosts().filter((post) => post.slug !== currentSlug);
  const sameCategory = others.filter((post) => post.category === category);
  const differentCategory = others.filter((post) => post.category !== category);
  return [...sameCategory, ...differentCategory].slice(0, limit);
}

/** Extracts top-level H2 headings for an article's table of contents. */
export function getArticleHeadings(
  post: BlogPost
): { id: string; text: string }[] {
  return post.blocks
    .filter((block) => block.type === "heading" && block.level === 2)
    .map((block) => ({
      id: block.type === "heading" ? block.id : "",
      text: block.type === "heading" ? block.text : "",
    }));
}

/** Formats an ISO YYYY-MM-DD date string deterministically across locales. */
export function formatBlogDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
