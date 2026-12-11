import type { Metadata } from "next";

/**
 * Metadata for a standalone page: its own title, description and canonical,
 * so it never inherits the homepage's canonical from the root layout.
 */
export function pageMetadata(
  path: string,
  title: string,
  description: string
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      title: `${title} · Maskit`,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · Maskit`,
      description,
    },
  };
}
