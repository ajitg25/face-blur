import type { Metadata } from "next";

import {
  createBreadcrumbSchema,
  createFaqSchema,
  createWebAppSchema,
  JsonLd,
} from "@/components/seo/JsonLd";
import { VideoMaskingApp } from "@/components/video/VideoMaskingApp";
import { VIDEO_FAQS } from "@/lib/faq-data";
import { SITE_URL } from "@/lib/site";

const VIDEO_TITLE = "Blur Faces in Video Online Free";
const VIDEO_DESCRIPTION =
  "Detect, track, and blur, pixelate, or cover faces with emojis in MP4, MOV, WebM, and MKV videos (including HEVC) locally in your browser with original audio preserved.";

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
  url: `${SITE_URL}/video`,
  browserRequirements: "Requires JavaScript, WebAssembly, and WebCodecs",
  description: VIDEO_DESCRIPTION,
  featureList: [
    "Local frame-by-frame face detection and per-person tracking",
    "Per-person blur, pixelation, emoji cover, and solid rectangle masking",
    "Browser-side MP4 and WebM export with original audio preserved",
  ],
});

const VIDEO_FAQ_SCHEMA = createFaqSchema(VIDEO_FAQS);

const VIDEO_BREADCRUMB_SCHEMA = createBreadcrumbSchema([
  { name: "Home", item: `${SITE_URL}` },
  { name: "Video Face Masking", item: `${SITE_URL}/video` },
]);

export default function VideoPage() {
  return (
    <>
      <JsonLd data={VIDEO_SCHEMA} />
      <JsonLd data={VIDEO_FAQ_SCHEMA} />
      <JsonLd data={VIDEO_BREADCRUMB_SCHEMA} />
      <VideoMaskingApp />
    </>
  );
}
