import Link from "next/link";

import { Features } from "@/components/landing/Features";
import { InfoPage, ProseSection, RELATED } from "@/components/landing/InfoPage";
import { createBreadcrumbSchema, JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_URL } from "@/lib/site";

const TITLE = "Features: Blur, Pixelate or Emoji-Mask Faces";
const DESCRIPTION =
  "Everything Maskit can do: automatic face detection, four masking styles, per-face control, manual boxes, and PNG, JPEG, MP4 or WebM export, all in your browser.";

export const metadata = pageMetadata("/features", TITLE, DESCRIPTION);

const BREADCRUMB = createBreadcrumbSchema([
  { name: "Home", item: SITE_URL },
  { name: "Features", item: `${SITE_URL}/features` },
]);

const STYLES = [
  {
    name: "Emoji",
    use: "Fun and friendly. Covers the whole face with an emoji you can drag and resize, great for social posts.",
  },
  {
    name: "Blur",
    use: "A soft Gaussian blur with adjustable strength. Keeps the photo natural while hiding who someone is.",
  },
  {
    name: "Pixelate",
    use: "A chunky mosaic. The classic look for news-style anonymising, with adjustable block size.",
  },
  {
    name: "Solid cover",
    use: "A plain colour block. The most certain way to hide a face, a licence plate or a screen.",
  },
] as const;

export default function FeaturesPage() {
  return (
    <>
      <JsonLd data={BREADCRUMB} />
      <InfoPage
        crumb="Features"
        title="Blur, pixelate or emoji-mask faces, right in your browser"
        lead="Maskit finds every face in a photo or video for you, then lets you choose how each one is hidden. Nothing is uploaded, and there's no account or watermark."
        related={[RELATED.howItWorks, RELATED.privacy, RELATED.video]}
      >
        <Features />

        <ProseSection title="Four ways to hide a face">
          <p>
            Pick one style for everyone, or a different one per face. Every
            style is drawn into the exported pixels, so it can&apos;t be
            removed afterwards.
          </p>
          <ul>
            {STYLES.map((s) => (
              <li key={s.name}>
                <strong>{s.name}:</strong> {s.use}
              </li>
            ))}
          </ul>
        </ProseSection>

        <ProseSection title="Photos and videos">
          <p>
            <strong>Photos:</strong> open a JPEG, PNG or WebP up to 25 MB.
            Faces are detected automatically, including small faces in group
            shots. You can switch any face off to keep it visible, or draw your
            own box over a licence plate, an ID card or a screen. Export a PNG
            or JPEG at full resolution with location and camera data removed.
          </p>
          <p>
            <strong>Videos:</strong> open an MP4, MOV, WebM or MKV clip up to
            two minutes long and 250 MB. Each person is tracked across frames,
            so their mask follows them as they move. Give each person their own
            style, fix any missed frames on the timeline, and export MP4 or
            WebM with the original audio. Try it on the{" "}
            <Link href="/video">video face blur tool</Link>.
          </p>
        </ProseSection>
      </InfoPage>
    </>
  );
}
