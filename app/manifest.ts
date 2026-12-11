import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Maskit: Private Face Blur & Anonymizer",
    short_name: "Maskit",
    description:
      "Detect faces automatically in photos and videos. Blur, pixelate, or cover them with emojis 100% locally in your browser.",
    start_url: "/",
    display: "standalone",
    background_color: "#060916",
    theme_color: "#060916",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
