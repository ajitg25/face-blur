import { FaqSection } from "@/components/landing/Faq";
import { InfoPage, RELATED } from "@/components/landing/InfoPage";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  JsonLd,
} from "@/components/seo/JsonLd";
import { HOME_FAQS, VIDEO_FAQS } from "@/lib/faq-data";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_URL } from "@/lib/site";

const TITLE = "FAQ: Face Blur Privacy, EXIF and Video";
const DESCRIPTION =
  "Answers to common questions about Maskit: whether files are uploaded, EXIF and GPS removal, whether blur can be reversed, partial masking, and video audio.";

export const metadata = pageMetadata("/faq", TITLE, DESCRIPTION);

const BREADCRUMB = createBreadcrumbSchema([
  { name: "Home", item: SITE_URL },
  { name: "FAQ", item: `${SITE_URL}/faq` },
]);

const FAQ_SCHEMA = createFaqSchema([...HOME_FAQS, ...VIDEO_FAQS]);

export default function FaqPage() {
  return (
    <>
      <JsonLd data={BREADCRUMB} />
      <JsonLd data={FAQ_SCHEMA} />
      <InfoPage
        crumb="FAQ"
        title="Frequently asked questions"
        lead="Everything people usually ask before trusting a face blur tool with their photos and videos."
        related={[RELATED.privacy, RELATED.howItWorks, RELATED.video]}
      >
        <FaqSection
          id="photos"
          title="Photos and privacy"
          subtitle="Uploads, EXIF data, reversing a blur, and keeping some faces visible."
          items={HOME_FAQS}
        />
        <FaqSection
          id="videos"
          title="Videos"
          subtitle="Tracking people across frames, per-person masks, and audio."
          items={VIDEO_FAQS}
        />
      </InfoPage>
    </>
  );
}
