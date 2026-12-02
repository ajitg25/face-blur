"use client";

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
            Ready to protect a photo?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-base text-primary-foreground/75 sm:text-lg">
            Detect and blur faces in seconds. No account, no upload, no cost.
          </p>
          <a
            href="#upload"
            className={cn(
              buttonVariants({ variant: "secondary", size: "lg" }),
              "mt-8 h-12 px-6 text-base shadow-sm"
            )}
          >
            Start blurring — It&apos;s free
          </a>
        </motion.div>
      </div>
    </section>
  );
}
