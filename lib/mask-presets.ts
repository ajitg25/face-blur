import type { BlurEffect } from "@/types/editor";

export const SOLID_COLOR_PRESETS = [
  { label: "Dark Navy", value: "#0f172a" },
  { label: "Black", value: "#000000" },
  { label: "Slate", value: "#64748b" },
  { label: "White", value: "#ffffff" },
] as const;

export const FACE_EMOJI_PRESETS = [
  { label: "Smile", value: "😊" },
  { label: "Grin", value: "😀" },
  { label: "Sunglasses", value: "😎" },
  { label: "Laugh", value: "😂" },
  { label: "Star-struck", value: "🤩" },
  { label: "Party", value: "🥳" },
  { label: "Gentle smile", value: "🙂" },
  { label: "Shush", value: "🤫" },
  { label: "Peeking", value: "🫣" },
  { label: "No mouth", value: "😶" },
  { label: "Robot", value: "🤖" },
  { label: "Alien", value: "👽" },
] as const;

export const DEFAULT_VIDEO_EFFECT: BlurEffect = "emoji";
export const DEFAULT_VIDEO_INTENSITY = 72;
export const DEFAULT_VIDEO_SOLID_COLOR = "#0f172a";
export const DEFAULT_VIDEO_EMOJI = "😊";

/** Short human label for a face's style, e.g. "Emoji 😊" or "Blur 72%". */
export function describeMaskStyle(style: {
  effect: BlurEffect;
  intensity: number;
  emoji: string;
}): string {
  if (style.effect === "emoji") return `Emoji ${style.emoji}`;
  if (style.effect === "blur") return `Blur ${style.intensity}%`;
  if (style.effect === "pixelate") return `Pixelate ${style.intensity}%`;
  return "Solid cover";
}
