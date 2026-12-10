import { SITE_URL } from "@/lib/site";
import type { FaqEntry, HowToStepEntry } from "@/components/seo/JsonLd";

/** Shared FAQ entries rendered on / and emitted via FAQPage JSON-LD. */
export const HOME_FAQS: readonly FaqEntry[] = [
  {
    question: "Do my photos or videos ever leave my device?",
    answer:
      "No. Face detection, tracking, and rendering run locally inside your browser using on-device MediaPipe WebAssembly models, HTML5 Canvas, and WebCodecs. Your files are never uploaded to or stored on any server.",
  },
  {
    question: "Does Maskit remove EXIF metadata and GPS location?",
    answer:
      "Yes. Exported PNG and JPEG photos are drawn fresh onto a clean canvas bitmap, stripping camera info, timestamps, and GPS coordinates automatically before download.",
  },
  {
    question: "Can blurred or pixelated faces be reversed after export?",
    answer:
      "No. When you download an edited photo or video, the Gaussian blur, pixelation mosaic, emoji overlay, or solid cover is permanently baked into the exported pixels with no recoverable original layer.",
  },
  {
    question: "Can I leave some faces visible or blur non-face details?",
    answer:
      "Yes. Toggle individual detected faces on or off so subjects stay visible while bystanders are masked, and draw manual boxes anywhere to censor license plates, IDs, screens, or signs.",
  },
  {
    question: "Can I blur faces in videos and keep the original audio?",
    answer:
      "Yes. Open the Video Masking tool at maskit.space/video to detect and track each person across frames, customize masks per person, and export MP4 or WebM locally with synchronized original audio preserved.",
  },
  {
    question: "Is Maskit free and watermark-free?",
    answer:
      "Yes. Maskit is 100% free with no account required, no daily limits, and no watermarks on exported photos or videos.",
  },
];

/** Shared FAQ entries rendered on /video and emitted via FAQPage JSON-LD. */
export const VIDEO_FAQS: readonly FaqEntry[] = [
  {
    question: "How does automatic video face tracking work locally?",
    answer:
      "Maskit runs MediaPipe face detection inside your browser across video frames, grouping recurring detections into per-person tracks so each person can receive their own blur, pixelation, emoji, or solid mask.",
  },
  {
    question: "Is my video uploaded anywhere for processing?",
    answer:
      "Never. Frame decoding, face tracking, masking overlays, and final MP4 or WebM encoding happen directly on your device using browser WebCodecs and Canvas.",
  },
  {
    question: "Does video export keep my original audio track?",
    answer:
      "Yes. Maskit preserves synchronized audio alongside the masked video stream when exporting locally.",
  },
  {
    question: "What video formats and codecs are supported?",
    answer:
      "Maskit supports MP4, MOV, WebM, MKV, M4V, and TS videos encoded with H.264, HEVC (H.265), VP9, VP8, or AV1, depending on your browser and device codec support, and exports MP4 or WebM with original audio preserved.",
  },
  {
    question: "Can I fix missed frames or change masks per person?",
    answer:
      "Yes. You can assign different styles per detected track, toggle individual people on or off, and adjust edge frames directly in the timeline before exporting.",
  },
];

/** Step definitions matching the visible How It Works workflow for HowTo JSON-LD. */
export const HOME_HOWTO_STEPS: readonly HowToStepEntry[] = [
  {
    name: "Upload",
    text: "Drop a photo or video from your device. It opens directly in the local browser editor without uploading to a server.",
    url: `${SITE_URL}/#upload`,
  },
  {
    name: "Detect & Track",
    text: "On-device MediaPipe models find faces in images and track each person across video frames.",
  },
  {
    name: "Mask",
    text: "Apply emojis, blur, pixelation, or solid covers globally or per person while keeping others visible.",
  },
  {
    name: "Download",
    text: "Export full-resolution PNG/JPEG photos with EXIF stripped or MP4/WebM videos with original audio preserved.",
  },
];
