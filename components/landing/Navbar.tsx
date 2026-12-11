import Link from "next/link";

import { ChatLaunchButton } from "@/components/chat/ChatLaunchButton";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { isChatEnabled } from "@/lib/chat/flag";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/video", label: "Video Masking" },
  { href: "/blog", label: "Blog" },
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#privacy", label: "Privacy" },
  { href: "/#faq", label: "FAQ" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.25rem] w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1.5 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-base font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {isChatEnabled() && (
            <ChatLaunchButton>
              <span aria-hidden>🎭</span>
              <span className="hidden lg:inline">Talk to a stranger</span>
              <span className="lg:hidden">Chat</span>
            </ChatLaunchButton>
          )}
          <ThemeToggle />
          <Link
            href="/#upload"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-9.5 px-4 text-[15px]"
            )}
          >
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
