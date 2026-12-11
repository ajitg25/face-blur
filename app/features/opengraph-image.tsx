import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Maskit features | Blur, pixelate or emoji-mask faces.";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function FeaturesOpenGraphImage() {
  return renderMaskitOgCard({
    badge: "100% on-device · maskit.space/features",
    heading: "Every way to hide a face.",
    description:
      "Automatic face detection, four masking styles, per-face control and full-quality exports.",
    chips: [
      "Emoji",
      "Blur",
      "Pixelate",
      "Solid Cover",
    ],
  });
}
