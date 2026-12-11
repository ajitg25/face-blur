import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Maskit privacy | Your photos never leave your device.";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function PrivacyOpenGraphImage() {
  return renderMaskitOgCard({
    badge: "100% on-device · maskit.space/privacy",
    heading: "Your photos stay on your device.",
    description:
      "No uploads, no accounts, EXIF and GPS data removed on export.",
    chips: [
      "No Uploads",
      "No Accounts",
      "EXIF Removed",
      "Works Offline",
    ],
  });
}
