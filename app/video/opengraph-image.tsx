import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Maskit Video | Blur faces in video online free.";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function VideoOpenGraphImage() {
  return renderMaskitOgCard({
    badge: "100% on-device · maskit.space/video",
    heading: "Blur faces in video, privately.",
    description:
      "Track each person across frames, swap styles per person, and export MP4 or WebM locally with audio intact.",
    chips: [
      "Auto Face Tracking",
      "Per-Person Masks",
      "Audio Preserved",
      "Local WebCodecs",
    ],
  });
}
