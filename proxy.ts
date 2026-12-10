import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { getAllBlogPosts } from "@/lib/blog";

const BLOG_SLUGS = new Set([
  ...getAllBlogPosts().map((post) => post.slug),
  // Metadata image routes that live directly under /blog.
  "opengraph-image",
  "twitter-image",
]);

/**
 * Unknown blog slugs must return a real 404. With Partial Prefetching the
 * page shell streams with status 200 before the page can call notFound(),
 * which Search Console reports as a soft 404.
 */
export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (slug && !BLOG_SLUGS.has(slug)) {
    // No route matches this path, so Next renders not-found with a 404.
    return NextResponse.rewrite(new URL("/__not-found", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/blog/:slug",
};
