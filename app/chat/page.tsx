import type { Metadata } from "next";

import { StrangerChat } from "@/components/chat/StrangerChat";

export const metadata: Metadata = {
  title: "Anonymous Chat with a Stranger",
  description:
    "Chat one-to-one with a random stranger. No sign up, no names, nothing saved.",
  alternates: { canonical: "/chat" },
  // Keep out of search until moderation is in place.
  robots: { index: false, follow: false },
};

export default function ChatPage() {
  return <StrangerChat />;
}
