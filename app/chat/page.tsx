import { notFound } from "next/navigation";

import { StrangerChat } from "@/components/chat/StrangerChat";
import {
  createBreadcrumbSchema,
  createWebAppSchema,
  JsonLd,
} from "@/components/seo/JsonLd";
import { isChatEnabled } from "@/lib/chat/flag";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_URL } from "@/lib/site";

const TITLE = "Talk to Strangers Anonymously, Free Random Chat";
const DESCRIPTION =
  "Chat one to one with a random stranger. No sign up, no names, nothing stored. Wear an emoji mask and share photos with faces hidden before they're sent.";

export const metadata = pageMetadata("/chat", TITLE, DESCRIPTION);

const CHAT_SCHEMA = createWebAppSchema({
  name: "Maskit Stranger Chat",
  url: `${SITE_URL}/chat`,
  browserRequirements: "Requires JavaScript and WebAssembly",
  description: DESCRIPTION,
  featureList: [
    "One to one chat with a random stranger, no account",
    "Random emoji mask as your identity",
    "Photos and selfies with faces masked on your device before sending",
    "Incoming photos blurred until you tap to view",
    "Links blocked, chats not stored",
  ],
});

const CHAT_BREADCRUMB = createBreadcrumbSchema([
  { name: "Home", item: SITE_URL },
  { name: "Stranger chat", item: `${SITE_URL}/chat` },
]);

export default function ChatPage() {
  if (!isChatEnabled()) notFound();
  return (
    <>
      <JsonLd data={CHAT_SCHEMA} />
      <JsonLd data={CHAT_BREADCRUMB} />
      <StrangerChat />
    </>
  );
}
