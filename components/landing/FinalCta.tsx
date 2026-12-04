"use client";

import Link from "next/link";
import { motion, type MotionProps } from "motion/react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const reveal: MotionProps = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" },
};

export function FinalCta() {
  return (
    <section className="border-t border-border/70">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <motion.div
          {...reveal}
          className="relative overflow-hidden rounded-2xl border border-border bg-primary px-6 py-14 text-center shadow-sm sm:px-12"
        >
          <h2 className="text-balance font-heading text-3xl font-semibold tracking-tight text-primary-foreground sm:text-4xl">
            Ready to protect a photo or video?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-base text-primary-foreground/75 sm:text-lg">
            Detect and mask faces in seconds. No account, no upload, no cost.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/#upload"
              className={cn(
                buttonVariants({ variant: "secondary", size: "lg" }),
                "h-12 px-6 text-base shadow-sm"
              )}
            >
              Mask a photo · Free
            </Link>
            <Link
              href="/video"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-12 border-primary-foreground/25 bg-transparent px-6 text-base text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              )}
            >
              Blur faces in video
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
