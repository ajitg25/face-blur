import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";

export interface RelatedLink {
  href: string;
  label: string;
  description: string;
}

interface InfoPageProps {
  /** Visible breadcrumb label for this page. */
  crumb: string;
  /** The page's only <h1>. */
  title: string;
  lead: string;
  children: ReactNode;
  related: readonly RelatedLink[];
}

/**
 * Shell for the standalone pages that used to be homepage anchors
 * (/features, /how-it-works, /privacy, /faq): real URLs with their own
 * heading and content so search engines can index each one.
 */
export function InfoPage({ crumb, title, lead, children, related }: InfoPageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <header className="mx-auto w-full max-w-3xl px-4 pt-12 pb-6 text-center sm:px-6 sm:pt-16">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <ol className="inline-flex items-center gap-1.5">
              <li>
                <Link href="/" className="transition-colors hover:text-foreground">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-foreground">
                {crumb}
              </li>
            </ol>
          </nav>
          <h1 className="mt-4 text-balance font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {title}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground">
            {lead}
          </p>
        </header>

        {children}

        <section className="border-t border-border/70">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              Keep reading
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-foreground/30"
                  >
                    <span className="flex items-center gap-1.5 font-medium text-foreground">
                      {link.label}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                    <span className="mt-1.5 text-[15px] leading-6 text-muted-foreground">
                      {link.description}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

/** A plain prose block (h2 + body) for page-specific content. */
export function ProseSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-border/70">
      <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
        <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h2>
        <div className="mt-5 space-y-4 text-[16px] leading-7 text-muted-foreground [&_strong]:font-medium [&_strong]:text-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-2">
          {children}
        </div>
      </div>
    </section>
  );
}

/** Related-page links shared across the standalone pages. */
export const RELATED = {
  features: {
    href: "/features",
    label: "Features",
    description: "Every masking style, photo and video options, and what you can export.",
  },
  howItWorks: {
    href: "/how-it-works",
    label: "How it works",
    description: "Upload, detect, mask, download: the four steps and what runs on your device.",
  },
  privacy: {
    href: "/privacy",
    label: "Privacy",
    description: "What stays on your device, what we measure, and how EXIF data is removed.",
  },
  faq: {
    href: "/faq",
    label: "FAQ",
    description: "Answers about uploads, EXIF, reversing blur, partial masking and video audio.",
  },
  chat: {
    href: "/chat",
    label: "Stranger chat",
    description: "Talk to a random stranger with an emoji mask. Photos get faces masked before they're sent.",
  },
  video: {
    href: "/video",
    label: "Blur faces in video",
    description: "Track every person across frames and export MP4 or WebM with the original audio.",
  },
  blog: {
    href: "/blog",
    label: "Guides",
    description: "Practical guides on face privacy, EXIF metadata, and how the tracking works.",
  },
} as const satisfies Record<string, RelatedLink>;
