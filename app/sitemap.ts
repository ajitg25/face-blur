import type { MetadataRoute } from "next";

import { getAllBlogPosts, SITE_URL } from "@/lib/blog";
import { isChatEnabled } from "@/lib/chat/flag";

const LAST_MODIFIED = "2026-12-11";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllBlogPosts();

  return [
    {
      url: SITE_URL,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/video`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...(isChatEnabled()
      ? [
          {
            url: `${SITE_URL}/chat`,
            lastModified: LAST_MODIFIED,
            changeFrequency: "weekly" as const,
            priority: 0.8,
          },
        ]
      : []),
    ...(["/features", "/how-it-works", "/privacy", "/faq"] as const).map(
      (path) => ({
        url: `${SITE_URL}${path}`,
        lastModified: LAST_MODIFIED,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })
    ),
    {
      url: `${SITE_URL}/blog`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
