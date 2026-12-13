import { MaskitApp } from "@/components/maskit-app";
import {
  createFaqSchema,
  createHowToSchema,
  createOrganizationSchema,
  createWebAppSchema,
  JsonLd,
} from "@/components/seo/JsonLd";
import { HOME_FAQS, HOME_HOWTO_STEPS } from "@/lib/faq-data";
import { SITE_URL } from "@/lib/site";

const HOME_SCHEMA = createWebAppSchema({
  name: "Maskit",
  url: `${SITE_URL}`,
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

const HOME_ORGANIZATION_SCHEMA = createOrganizationSchema();
const HOME_FAQ_SCHEMA = createFaqSchema(HOME_FAQS);

const HOME_HOWTO_SCHEMA = createHowToSchema({
  name: "How to blur or mask faces in photos and videos privately",
  description:
    "Detect and mask faces automatically in your browser without uploading files to any server.",
  url: `${SITE_URL}/#how-it-works`,
  steps: HOME_HOWTO_STEPS,
});

export default function Home() {
  return (
    <>
      <JsonLd data={HOME_ORGANIZATION_SCHEMA} />
      <JsonLd data={HOME_SCHEMA} />
      <JsonLd data={HOME_FAQ_SCHEMA} />
      <JsonLd data={HOME_HOWTO_SCHEMA} />
      <MaskitApp />
    </>
  );
}
