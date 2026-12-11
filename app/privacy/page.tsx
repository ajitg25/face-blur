import Link from "next/link";

import { InfoPage, ProseSection, RELATED } from "@/components/landing/InfoPage";
import { Privacy } from "@/components/landing/Privacy";
import { createBreadcrumbSchema, JsonLd } from "@/components/seo/JsonLd";
import { areLettersEnabled, isChatEnabled } from "@/lib/chat/flag";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_URL } from "@/lib/site";

const TITLE = "Privacy: Your Photos Never Leave Your Device";
const DESCRIPTION =
  "How Maskit handles your data: photos and videos are processed only in your browser, exports strip EXIF and GPS data, and analytics never include images or file names.";

export const metadata = pageMetadata("/privacy", TITLE, DESCRIPTION);

const BREADCRUMB = createBreadcrumbSchema([
  { name: "Home", item: SITE_URL },
  { name: "Privacy", item: `${SITE_URL}/privacy` },
]);

export default function PrivacyPage() {
  const chat = isChatEnabled();

  return (
    <>
      <JsonLd data={BREADCRUMB} />
      <InfoPage
        crumb="Privacy"
        title="Your photos and videos never leave your device"
        lead="Maskit was built so you don't have to trust a server with the faces you're trying to protect. Here is exactly what happens to your files and what we do and don't collect."
        related={[RELATED.howItWorks, RELATED.faq, RELATED.blog]}
      >
        <Privacy />

        <ProseSection title="Location and camera data (EXIF)">
          <p>
            Photos from phones usually carry hidden EXIF data: GPS coordinates,
            the camera model and when the photo was taken. When you download
            from Maskit, the image is drawn fresh onto a clean canvas, so none
            of that data is copied into the exported file. Read more in our
            guide to{" "}
            <Link href="/blog/exif-metadata-gps-photo-privacy">
              EXIF metadata and GPS privacy
            </Link>
            .
          </p>
        </ProseSection>

        <ProseSection title="What we do collect">
          <p>
            We use Vercel Web Analytics and Google Analytics to see how many
            people visit and which features they use. Alongside page views, we
            record a few anonymous events, for example that an image was
            exported as a PNG with three faces hidden, or that a video was
            exported as MP4.
          </p>
          <ul>
            <li>
              <strong>Never collected:</strong> your photos, videos, frames,
              face data, file names or image dimensions.
            </li>
            <li>
              <strong>No account:</strong> we don&apos;t ask for a name, email
              or sign-in.
            </li>
          </ul>
        </ProseSection>

        {chat && (
          <ProseSection title="Stranger chat">
            <p>
              <Link href="/chat">Stranger chat</Link> is the one part of Maskit
              that sends something off your device, because messages have to
              reach the other person. They are passed along live through our
              realtime provider (Supabase) and are never stored. When the chat
              ends, they&apos;re gone.
            </p>
            <p>
              Photos and selfies you share there are masked on your device
              first: every detected face is covered with an emoji, you see the
              result and approve it, and only that masked version is sent. The
              original never leaves your browser.
            </p>
            <p>
              If you leave &ldquo;show my country&rdquo; on, the stranger sees
              your country flag. It comes from the country our host (Vercel)
              detects for your connection; your IP address itself is never shown
              to anyone or stored. Turn it off before you start and they see 🌍
              instead.
            </p>
            {areLettersEnabled() && (
              <p>
                <strong>Letters for strangers.</strong> While you wait for a
              match you can leave a short letter (240 characters, no links or
              contact details). This is the one thing in chat that is stored.
              Letters are kept in our database (Supabase), and the newest one
              is shown to people who open the mailbox while they wait, so many
              strangers may read yours. We store the text, when it was left,
              how many times it was opened and, only if you chose to show it,
              your country code. Nothing else about you, so we can&apos;t tell
              which letter is yours. Don&apos;t put anything in a letter you
              wouldn&apos;t want strangers to read.
            </p>
            )}
            <p>
              <strong>What you share is your responsibility.</strong> We
              don&apos;t save chats, photos or any details about who you talked
              to, so there is nothing for us to recover, review or delete later.
              The same goes the other way: anything you send can be seen,
              screenshotted or saved by the other person, and we can&apos;t take
              it back. Don&apos;t share your name, phone number, location or
              accounts, and only send photos you&apos;d be comfortable with a
              stranger keeping.
            </p>
          </ProseSection>
        )}
      </InfoPage>
    </>
  );
}
