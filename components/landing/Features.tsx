"use client";

import { motion, type MotionProps } from "motion/react";
import {
  Layers,
  MousePointerClick,
  ShieldCheck,
  UserCheck,
  WandSparkles,
  ZoomIn,
} from "lucide-react";

const reveal: MotionProps = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" },
};

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "On-device detection",
    description:
      "Face detection and tracking run entirely in your browser. No photo or video data is ever sent to a server.",
  },
  {
    icon: MousePointerClick,
    title: "Selective masking",
    description:
      "Every detected face or tracked person is masked by default. Toggle anyone you want to keep visible.",
  },
  {
    icon: WandSparkles,
    title: "Four effects",
    description:
      "Choose a soft blur, chunky pixelation, a solid cover, or face emojis, even per individual in videos.",
  },
  {
    icon: ZoomIn,
    title: "Precise control",
    description:
      "Zoom into photos or scrub video timelines to adjust boxes and fix uncertain tracking intervals.",
  },
  {
    icon: Layers,
    title: "Full-quality exports",
    description:
      "Download PNG or JPEG photos, or MP4 and WebM videos locally with original audio preserved.",
  },
  {
    icon: UserCheck,
    title: "No accounts required",
    description:
      "Open Maskit and start masking photos or videos right away. No sign-up, no watermarks, nothing to install.",
  },
];

export function Features() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-t border-border/70 bg-card/40"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Privacy-first, by design
          </h2>
          <p className="mt-3 text-pretty text-base text-muted-foreground sm:text-lg">
            Everything Maskit needs to run is already in your browser.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.title}
              {...reveal}
              transition={{
                duration: 0.5,
                delay: (index % 3) * 0.06,
                ease: "easeOut",
              }}
              className="rounded-xl border border-border bg-card p-6 shadow-xs"
            >
              <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-background text-primary shadow-xs">
                <feature.icon className="size-4.5" />
              </span>
              <h3 className="mt-5 font-heading text-lg font-medium text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
