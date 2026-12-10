import Link from "next/link";
import type { ReactNode } from "react";

const LINK_PATTERN = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * Renders article text with `[label](/path)` links. Internal paths use
 * next/link so guides link to the tools and to each other in plain HTML.
 */
export function InlineText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;

  for (const match of text.matchAll(LINK_PATTERN)) {
    const [whole, label, href] = match;
    const start = match.index ?? 0;
    if (start > last) parts.push(text.slice(last, start));

    const className =
      "font-medium text-foreground underline decoration-primary/40 underline-offset-4 transition-colors hover:decoration-primary";
    parts.push(
      href.startsWith("/") ? (
        <Link key={start} href={href} className={className}>
          {label}
        </Link>
      ) : (
        <a key={start} href={href} className={className} rel="noopener">
          {label}
        </a>
      )
    );
    last = start + whole.length;
  }

  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
