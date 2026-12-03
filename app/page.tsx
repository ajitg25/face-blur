import { MaskitApp } from "@/components/maskit-app";
import { createWebAppSchema, JsonLd } from "@/components/seo/JsonLd";

const HOME_SCHEMA = createWebAppSchema({
  name: "Maskit",
  url: "https://maskit.space",
  browserRequirements: "Requires JavaScript and WebAssembly",
  description:
    "Privacy-first, browser-based photo and video face anonymizer with automatic on-device face detection, Gaussian blur, pixelation, emoji masking, and solid covers.",
  featureList: [
    "100% on-device MediaPipe face detection via WebAssembly",
    "Gaussian blur, nearest-neighbor pixelation, emoji masking, and solid color cover",
    "Selective per-person face toggling and manual face boxes",
    "PNG and JPEG export with EXIF metadata stripped",
    "Browser-based MP4 and WebM video face tracking with audio preserved",
  ],
});

export default function Home() {
  return (
    <>
      <JsonLd data={HOME_SCHEMA} />
      <MaskitApp />
    </>
  );
}
