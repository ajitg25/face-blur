import Link from "next/link";

import { HowItWorks } from "@/components/landing/HowItWorks";
import { InfoPage, ProseSection, RELATED } from "@/components/landing/InfoPage";
import {
  createBreadcrumbSchema,
  createHowToSchema,
  JsonLd,
} from "@/components/seo/JsonLd";
import { HOME_HOWTO_STEPS } from "@/lib/faq-data";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_URL } from "@/lib/site";

const TITLE = "How It Works: Blur Faces Without Uploading";
const DESCRIPTION =
  "How Maskit hides faces in four steps: upload, detect and track, mask, download. Face detection runs on your device, so your photos and videos never leave it.";

export const metadata = pageMetadata("/how-it-works", TITLE, DESCRIPTION);

const BREADCRUMB = createBreadcrumbSchema([
  { name: "Home", item: SITE_URL },
  { name: "How it works", item: `${SITE_URL}/how-it-works` },
]);

const HOWTO = createHowToSchema({
  name: "How to blur or mask faces in photos and videos privately",
  description: DESCRIPTION,
  url: `${SITE_URL}/how-it-works`,
  steps: HOME_HOWTO_STEPS,
});

export default function HowItWorksPage() {
  return (
    <>
      <JsonLd data={BREADCRUMB} />
      <JsonLd data={HOWTO} />
      <InfoPage
        crumb="How it works"
        title="How Maskit blurs faces without uploading anything"
        lead="Four steps, all inside your browser tab: open a file, let Maskit find the faces, choose how to hide them, and download the result."
        related={[RELATED.features, RELATED.privacy, RELATED.blog]}
      >
        <HowItWorks />

        <ProseSection title="What runs on your device">
          <p>
            When you open a photo, Maskit decodes it in memory and runs a small
            face detection model (Google&apos;s MediaPipe face detector) using
            WebAssembly. To catch small faces in group photos, it scans the
            whole image and then overlapping tiles of it, and merges the
            results.
          </p>
          <p>
            The mask is drawn with the browser&apos;s Canvas API. When you
            download, the image is drawn fresh onto a clean canvas, which is why
            location, camera and timestamp data don&apos;t come along.
          </p>
        </ProseSection>

        <ProseSection title="How videos are tracked">
          <p>
            For videos, Maskit samples frames, detects faces in each one, and
            links detections of the same person from frame to frame by
            comparing where they are, how big they are and what they look like.
            That gives every person a track, so their mask follows them and you
            can style each person separately.
          </p>
          <p>
            The finished video is encoded in the browser with WebCodecs, and
            the original audio is copied across. For the details, read{" "}
            <Link href="/blog/how-face-tracking-works-in-the-browser">
              how we track faces across video frames
            </Link>{" "}
            and{" "}
            <Link href="/blog/emoji-that-follows-a-moving-face">
              how an emoji stays stuck to a moving face
            </Link>
            .
          </p>
        </ProseSection>
      </InfoPage>
    </>
  );
}
