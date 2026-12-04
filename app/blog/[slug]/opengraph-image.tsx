import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";
import { getBlogPostBySlug } from "@/lib/blog";

export const alt = "Maskit Privacy Guide";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default async function BlogPostOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return renderMaskitOgCard({
      badge: "Maskit Blog · maskit.space/blog",
      heading: "Privacy & photo security guides.",
      description:
        "Learn how to blur faces, strip EXIF metadata, and share media safely online.",
      chips: ["On-Device AI", "Zero Upload", "EXIF Removal", "Free Tool"],
      headingSize: 60,
    });
  }

  return renderMaskitOgCard({
    badge: `${post.category} · ${post.readingTime}`,
    heading: post.title,
    description: post.description,
    chips: post.ogChips,
    headingSize: 52,
  });
}
