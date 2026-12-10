"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Film, ShieldCheck, Sparkles, Video } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { FaqSection } from "@/components/landing/Faq";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { VideoEditorLayout } from "@/components/video/VideoEditorLayout";
import { VideoUploadZone } from "@/components/video/VideoUploadZone";
import { VIDEO_FAQS } from "@/lib/faq-data";
import { disposeVideoFaceDetector } from "@/lib/video-face-detection";
import { useVideoStore } from "@/store/video-store";
import type { ReactNode } from "react";

let scheduledCleanupTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Client shell for /video that displays the video upload prompt until a file
 * is loaded, then renders the full video face-masking workspace.
 */
/** `guides` is rendered on the server and shown on the landing view. */
export function VideoMaskingApp({ guides }: { guides?: ReactNode }) {
  const videoUrl = useVideoStore((s) => s.videoUrl);
  const metadata = useVideoStore((s) => s.metadata);

  const isEditorActive = Boolean(videoUrl && metadata);

  useEffect(() => {
    // Cancel pending cleanup when React StrictMode remounts immediately after
    // navigating from the homepage with an already-loaded video in the store.
    if (scheduledCleanupTimer) {
      clearTimeout(scheduledCleanupTimer);
      scheduledCleanupTimer = null;
    }

    return () => {
      scheduledCleanupTimer = setTimeout(() => {
        useVideoStore.getState().clearVideoSession();
        disposeVideoFaceDetector();
        scheduledCleanupTimer = null;
      }, 50);
    };
  }, []);

  return (
    <AnimatePresence initial={false} mode="wait">
      {isEditorActive ? (
        <motion.div
          key="video-editor"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="flex min-h-dvh flex-1 flex-col md:h-dvh md:min-h-0 md:overflow-hidden"
        >
          <VideoEditorLayout />
        </motion.div>
      ) : (
        <motion.div
          key="video-landing"
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="flex min-h-dvh flex-1 flex-col bg-background"
        >
          <Navbar />

          <main className="flex-1">
            <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
            <div className="mb-6 flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" />
                <span>Switch to Image Masking</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                <Video className="size-3.5" />
                <span>Video Masking</span>
              </span>
            </div>

            <div className="mb-8 max-w-2xl text-center">
              <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
                Track and mask faces in any video, privately
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Detect and track individual people across frames, apply blur,
                pixelation, emojis, or solid covers per person, and export your
                edited video locally with original audio intact.
              </p>
            </div>

            <VideoUploadZone />

            <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
              <div className="rounded-xl border border-border/70 bg-card/70 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <ShieldCheck className="size-4 text-emerald-500" />
                  <span>100% On-Device</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  Videos stay in your browser using MediaPipe and WebCodecs.
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/70 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Sparkles className="size-4 text-primary" />
                  <span>Per-Person Masks</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  Assign different effects to each person and fix edge frames.
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/70 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Film className="size-4 text-sky-500" />
                  <span>Audio Preserved</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  Export MP4 or WebM locally with synchronized original audio.
                </p>
              </div>
            </div>
            </div>

            {guides}

            <FaqSection
              id="video-faq"
              title="Video face masking FAQ"
              subtitle="How per-person frame tracking, original audio preservation, and local WebCodecs export work."
              items={VIDEO_FAQS}
            />
          </main>

          <Footer />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
