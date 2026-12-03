"use client";

import { motion, type MotionProps } from "motion/react";
import { Download, ScanFace, Sparkles, Upload } from "lucide-react";

const reveal: MotionProps = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" },
};

const STEPS = [
  {
    icon: Upload,
    title: "Upload",
    description:
      "Drop a photo or video from your device. It opens directly in the local browser editor.",
  },
  {
    icon: ScanFace,
    title: "Detect & Track",
    description:
      "On-device MediaPipe models find faces in images and track each person across video frames.",
  },
  {
    icon: Sparkles,
    title: "Mask",
    description:
      "Apply emojis, blur, pixelation, or solid covers globally or per person while keeping others visible.",
  },
  {
    icon: Download,
    title: "Download",
    description:
      "Export full-resolution PNG/JPEG photos or MP4/WebM videos with original audio preserved.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-t border-border/70"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            How it works
          </h2>
          <p className="mt-3 text-pretty text-base text-muted-foreground sm:text-lg">
            Four steps, a few seconds, and nothing ever leaves your browser.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <motion.div
              key={step.title}
              {...reveal}
              transition={{
                duration: 0.5,
                delay: index * 0.06,
                ease: "easeOut",
              }}
              className="relative rounded-xl border border-border bg-card p-6 shadow-xs"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <step.icon className="size-4.5" />
              </span>
              <h3 className="mt-5 font-heading text-lg font-medium text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
