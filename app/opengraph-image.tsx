import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Maskit | Mask anything. Share confidently.";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderMaskitOgCard({
    badge: "100% on-device · maskit.space",
    heading: "Mask anything. Share confidently.",
    description:
      "Detect faces automatically. Blur, pixelate, or cover them with emojis. You decide what stays visible.",
    chips: ["Emoji Masking", "Smart Blur", "Pixelation", "Solid Cover"],
  });
}
