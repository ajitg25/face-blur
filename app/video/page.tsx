import type { Metadata } from "next";

import { VideoMaskingApp } from "@/components/video/VideoMaskingApp";

export const metadata: Metadata = {
  title: "Video Face Masking | Maskit",
  description:
    "Detect, track, and mask individual faces in MP4 and WebM videos locally in your browser with original audio preserved.",
};

export default function VideoPage() {
  return <VideoMaskingApp />;
}
