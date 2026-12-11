import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "How Maskit works | Blur faces without uploading.";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function HowItWorksOpenGraphImage() {
  return renderMaskitOgCard({
    badge: "100% on-device · maskit.space/how-it-works",
    heading: "Upload. Detect. Mask. Download.",
    description:
      "Face detection runs on your device, so your photos and videos never leave it.",
    chips: [
      "On-Device AI",
      "Video Tracking",
      "EXIF Stripped",
      "No Upload",
    ],
  });
}
