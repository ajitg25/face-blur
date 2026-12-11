import {
  OG_IMAGE_SIZE,
  renderMaskitOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Maskit stranger chat | Talk to strangers with your face hidden.";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function ChatOpenGraphImage() {
  return renderMaskitOgCard({
    badge: "No sign up · maskit.space/chat",
    heading: "Talk to a stranger. Keep your mask on.",
    description:
      "One random person, one chat. Photos get every face covered with an emoji before they're sent.",
    chips: ["Emoji Mask", "Masked Selfies", "Links Blocked", "Nothing Stored"],
  });
}
