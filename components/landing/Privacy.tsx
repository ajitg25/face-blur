"use client";

import { motion, type MotionProps } from "motion/react";
import { Info, Lock, ServerOff, UserCheck, WifiOff } from "lucide-react";

const reveal: MotionProps = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: "easeOut" },
};

const POINTS = [
  {
    icon: ServerOff,
    title: "Nothing is uploaded",
    description:
      "Images are decoded and processed in memory. There is no upload endpoint and no image API.",
  },
  {
    icon: Lock,
    title: "Local processing only",
    description:
      "Detection and blurring use WebAssembly and the Canvas API that ship with your browser.",
  },
  {
    icon: UserCheck,
    title: "No accounts, no photo logging",
    description:
      "We don't ask you to sign in, and your photos, filenames, and faces are never tracked or stored.",
  },
  {
    icon: WifiOff,
    title: "Works offline",
    description:
      "The detection model is bundled with the app, so it keeps working without a connection.",
  },
];

export function Privacy() {
  return (
    <section id="privacy" className="scroll-mt-20 border-t border-border/70">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <motion.div {...reveal}>
            <p className="text-sm font-medium tracking-wide text-primary uppercase">
              Privacy
            </p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Your photos stay on your device
            </h2>
            <p className="mt-4 text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
              FaceBlur is built around a simple rule: your image never leaves
              your browser. Detection and editing happen locally, so there is no
              server to trust and nothing to leak.
            </p>
            <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-3.5 text-[15px] text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="leading-6">
                Blurring reduces how easily a face can be recognized, but it is
                not a guarantee of complete anonymization. Always review the
                preview before sharing sensitive photos.
              </p>
            </div>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2">
            {POINTS.map((point, index) => (
              <motion.div
                key={point.title}
                {...reveal}
                transition={{
                  duration: 0.5,
                  delay: index * 0.05,
                  ease: "easeOut",
                }}
                className="rounded-xl border border-border bg-card p-5 shadow-xs"
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <point.icon className="size-4.5" />
                </span>
                <h3 className="mt-4 font-heading text-base font-medium text-foreground">
                  {point.title}
                </h3>
                <p className="mt-1.5 text-[15px] leading-6 text-muted-foreground">
                  {point.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
