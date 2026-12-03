import type { Metadata } from "next";

import { createWebAppSchema, JsonLd } from "@/components/seo/JsonLd";
import { VideoMaskingApp } from "@/components/video/VideoMaskingApp";

const VIDEO_TITLE = "Blur Faces in Video Online Free";
const VIDEO_DESCRIPTION =
  "Detect, track, and blur, pixelate, or cover faces with emojis in MP4 and WebM videos locally in your browser with original audio preserved.";

export const metadata: Metadata = {
  title: VIDEO_TITLE,
  description: VIDEO_DESCRIPTION,
  alternates: {
    canonical: "/video",
  },
  openGraph: {
    type: "website",
    url: "/video",
    title: `${VIDEO_TITLE} · Maskit`,
    description: VIDEO_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${VIDEO_TITLE} · Maskit`,
    description: VIDEO_DESCRIPTION,
  },
};

const VIDEO_SCHEMA = createWebAppSchema({
  name: "Maskit Video Face Masking",
  url: "https://maskit.space/video",
  browserRequirements: "Requires JavaScript, WebAssembly, and WebCodecs",
  description: VIDEO_DESCRIPTION,
});

export default function VideoPage() {
  return (
    <>
      <JsonLd data={VIDEO_SCHEMA} />
      <VideoMaskingApp />
    </>
  );
}
