"use client";

import { motion, type MotionProps } from "motion/react";
import { Lock, ShieldCheck } from "lucide-react";

import { UploadZone } from "@/components/landing/UploadZone";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const fadeUp = (delay = 0): MotionProps => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: "easeOut" },
});

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] bg-gradient-to-b from-accent/60 via-background to-background"
      />
      <div className="relative mx-auto w-full max-w-6xl px-4 pt-16 pb-8 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <motion.p
            {...fadeUp(0)}
            className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium text-muted-foreground shadow-xs"
          >
            <ShieldCheck className="size-4 text-primary" />
            100% on-device — your photos never leave your browser
          </motion.p>

          <motion.h1
            {...fadeUp(0.05)}
            className="text-balance font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-6xl md:text-[4.25rem] md:leading-[1.06]"
          >
            Blur faces. Protect privacy.
          </motion.h1>

          <motion.p
            {...fadeUp(0.1)}
            className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground sm:text-xl"
          >
            Automatically detect and blur faces in your photos. Choose exactly
            who stays visible. No uploads. No accounts. Completely private.
          </motion.p>

          <motion.div
            {...fadeUp(0.15)}
            className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <a
              href="#upload"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 px-6 text-base shadow-sm"
              )}
            >
              Start blurring — It&apos;s free
            </a>
            <span className="inline-flex items-center gap-2 text-[15px] text-muted-foreground">
              <Lock className="size-4" />
              Your images never leave your device.
            </span>
          </motion.div>
        </div>

        <motion.div
          id="upload"
          {...fadeUp(0.2)}
          className="scroll-mt-24 pt-12 sm:pt-16"
        >
          <UploadZone />
        </motion.div>
      </div>
    </section>
  );
}
