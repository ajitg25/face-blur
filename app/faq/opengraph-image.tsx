import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Maskit FAQ | Face blur privacy, EXIF and video.";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function FaqOpenGraphImage() {
  return renderMaskitOgCard({
    badge: "100% on-device · maskit.space/faq",
    heading: "Questions, answered.",
    description:
      "Uploads, EXIF and GPS removal, reversing blur, partial masking and video audio.",
    chips: [
      "Privacy",
      "EXIF",
      "Video",
      "Audio",
    ],
  });
}
