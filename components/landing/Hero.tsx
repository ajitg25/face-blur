"use client";

import { motion, type MotionProps } from "motion/react";
import { Film, Image as ImageIcon, Lock, ShieldCheck } from "lucide-react";

import { ChatBanner } from "@/components/chat/ChatBanner";
import { UploadZone } from "@/components/landing/UploadZone";
import { VideoUploadZone } from "@/components/video/VideoUploadZone";
import { buttonVariants } from "@/components/ui/button";
import { isChatEnabled } from "@/lib/chat/flag";
import { cn } from "@/lib/utils";
import { useVideoStore } from "@/store/video-store";

const fadeUp = (delay = 0): MotionProps => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: "easeOut" },
});

export function Hero() {
  const mode = useVideoStore((s) => s.homeMode);
  const setMode = useVideoStore((s) => s.setHomeMode);

  return (
    <section id="top" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] bg-gradient-to-b from-accent/60 via-background to-background"
      />
      <div className="relative mx-auto w-full max-w-6xl px-4 pt-16 pb-8 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          {isChatEnabled() && <ChatBanner />}

          <motion.p
            {...fadeUp(0)}
            className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium text-muted-foreground shadow-xs"
          >
            <ShieldCheck className="size-4 text-primary" />
            100% on-device. Your media never leaves your browser.
          </motion.p>

          <h1 className="text-balance font-heading text-4xl font-semibold tracking-tight text-foreground sm:text-6xl md:text-[4.25rem] md:leading-[1.06]">
            Blur faces in photos and videos, free and private
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground sm:text-xl">
            Mask anything. Share confidently. Faces are found automatically, then
            you blur, pixelate, or cover them with emojis. You decide what stays
            visible.
          </p>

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
              Start masking · It&apos;s free
            </a>
            <span className="inline-flex items-center gap-2 text-[15px] text-muted-foreground">
              <Lock className="size-4" />
              Your photos &amp; videos never leave your device.
            </span>
          </motion.div>
        </div>

        <motion.div
          id="upload"
          {...fadeUp(0.2)}
          className="scroll-mt-24 pt-12 sm:pt-16"
        >
          <div className="mb-5 flex justify-center">
            <div
              role="tablist"
              aria-label="Choose media type"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "image"}
                onClick={() => setMode("image")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all",
                  mode === "image"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <ImageIcon className="size-4" />
                <span>Image Masking</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "video"}
                onClick={() => setMode("video")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all",
                  mode === "video"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Film className="size-4" />
                <span>Video Masking</span>
              </button>
            </div>
          </div>

          {mode === "image" ? (
            <UploadZone />
          ) : (
            <VideoUploadZone redirectOnSelect />
          )}
        </motion.div>
      </div>
    </section>
  );
}
