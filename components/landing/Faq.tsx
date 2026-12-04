import { ChevronDown } from "lucide-react";

import type { FaqEntry } from "@/components/seo/JsonLd";
import { cn } from "@/lib/utils";

interface FaqSectionProps {
  id?: string;
  title: string;
  subtitle: string;
  items: readonly FaqEntry[];
  className?: string;
}

/** Accessible, crawlable FAQ section backed by native details/summary elements. */
export function FaqSection({
  id = "faq",
  title,
  subtitle,
  items,
  className,
}: FaqSectionProps) {
  return (
    <section
      id={id}
      className={cn("scroll-mt-20 border-t border-border/70", className)}
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h2>
          <p className="mt-3 text-pretty text-base text-muted-foreground sm:text-lg">
            {subtitle}
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-3xl space-y-3">
          {items.map((item) => (
            <details
              key={item.question}
              className="group rounded-xl border border-border bg-card shadow-xs transition-colors open:border-border"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-heading text-base font-medium text-foreground sm:px-6 sm:py-5 sm:text-lg [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <ChevronDown className="size-4.5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="border-t border-border/60 px-5 pb-5 pt-3.5 text-[15px] leading-relaxed text-muted-foreground sm:px-6">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
