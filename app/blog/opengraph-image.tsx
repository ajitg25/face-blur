import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Maskit Blog | Privacy & Photo Security Guides";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function BlogOpenGraphImage() {
  return renderMaskitOgCard({
    badge: "Privacy Guides · maskit.space/blog",
    heading: "Photo & video privacy, explained.",
    description:
      "Practical guides on blurring faces for social media, stripping EXIF GPS data, and keeping sensitive media 100% on your device.",
    chips: [
      "Social Media Safety",
      "EXIF & GPS",
      "AI Unblur Myths",
      "Local Processing",
    ],
  });
}
