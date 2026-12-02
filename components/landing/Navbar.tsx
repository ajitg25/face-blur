import Link from "next/link";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#privacy", label: "Privacy" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.25rem] w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <a
          href="#top"
          className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo />
        </a>

        <nav className="hidden items-center gap-1.5 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-base font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
          <Link
            href="/video"
            className="rounded-lg px-3.5 py-2 text-base font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Video Masking
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            href="/video"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-9.5 px-3.5 text-[14px] md:hidden"
            )}
          >
            Video
          </Link>
          <a
            href="#upload"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-9.5 px-4 text-[15px]"
            )}
          >
            Get started
          </a>
        </div>
      </div>
    </header>
  );
}
