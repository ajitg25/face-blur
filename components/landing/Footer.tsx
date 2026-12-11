import Link from "next/link";
import { Lock } from "lucide-react";

import { Logo } from "@/components/logo";
import { isChatEnabled } from "@/lib/chat/flag";

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-card/30">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 py-9 text-base text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Logo />
          <span className="hidden text-border sm:inline">|</span>
          <span className="inline-flex items-center gap-2">
            <Lock className="size-4" />
            All processing runs locally in your browser
          </span>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-6"
        >
          <Link
            href="/video"
            className="transition-colors hover:text-foreground"
          >
            Video Masking
          </Link>
          <Link
            href="/blog"
            className="transition-colors hover:text-foreground"
          >
            Blog
          </Link>
          {isChatEnabled() && (
            <Link
              href="/chat"
              className="transition-colors hover:text-foreground"
            >
              Stranger chat
            </Link>
          )}
          <Link
            href="/#features"
            className="transition-colors hover:text-foreground"
          >
            Features
          </Link>
          <Link
            href="/#how-it-works"
            className="transition-colors hover:text-foreground"
          >
            How it works
          </Link>
          <Link
            href="/#privacy"
            className="transition-colors hover:text-foreground"
          >
            Privacy
          </Link>
          <Link
            href="/#faq"
            className="transition-colors hover:text-foreground"
          >
            FAQ
          </Link>
          <a
            href="https://x.com/unfiltered_ajit"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            <span>Support:</span>
            <span className="font-medium text-foreground">@unfiltered_ajit</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}
