"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Film, LoaderCircle, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { formatFileSize } from "@/lib/image-utils";
import { cn } from "@/lib/utils";
import {
  ACCEPTED_VIDEO_ACCEPT_ATTR,
  MAX_VIDEO_FILE_SIZE_BYTES,
  validateVideoFile,
} from "@/lib/video-utils";
import { useVideoStore } from "@/store/video-store";

interface VideoUploadZoneProps {
  /** Navigate to `/video` after loading when rendered on the landing page. */
  redirectOnSelect?: boolean;
}

export function VideoUploadZone({
  redirectOnSelect = false,
}: VideoUploadZoneProps) {
  const router = useRouter();
  const loadVideo = useVideoStore((s) => s.loadVideo);
  const videoUrl = useVideoStore((s) => s.videoUrl);
  const inputRef = useRef<HTMLInputElement>(null);
  const loadingFileRef = useRef(false);

  const [isDragging, setIsDragging] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedInfo, setSelectedInfo] = useState<{
    name: string;
    size: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reset upload indicator whenever the video session is cleared (e.g., returning
  // to `/` from `/video` when Next.js router cache restores this component).
  useEffect(() => {
    if (!videoUrl && !loadingFileRef.current && isBusy) {
      setIsBusy(false);
      setProgress(0);
      setSelectedInfo(null);
    }
  }, [isBusy, videoUrl]);

  const openPicker = useCallback(() => {
    if (!isBusy) inputRef.current?.click();
  }, [isBusy]);

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setError(null);

      const validation = validateVideoFile(file);
      if (!validation.valid) {
        setError(validation.error);
        toast.error(validation.error);
        return;
      }

      loadingFileRef.current = true;
      setSelectedInfo({ name: file.name, size: file.size });
      setIsBusy(true);
      setProgress(40);

      try {
        await loadVideo(file);
        loadingFileRef.current = false;
        setProgress(100);
        if (redirectOnSelect) {
          router.push("/video");
          setTimeout(() => {
            setIsBusy(false);
            setProgress(0);
            setSelectedInfo(null);
          }, 300);
        } else {
          setIsBusy(false);
        }
      } catch (err) {
        loadingFileRef.current = false;
        const message =
          err instanceof Error
            ? err.message
            : "Could not open this video file.";
        setError(message);
        setSelectedInfo(null);
        setProgress(0);
        setIsBusy(false);
        toast.error(message);
      }
    },
    [loadVideo, redirectOnSelect, router]
  );

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_VIDEO_ACCEPT_ATTR}
        className="hidden"
        onChange={handleInputChange}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload a video to mask faces"
        aria-busy={isBusy}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border border-dashed px-6 py-12 text-center shadow-xs outline-none transition-all focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 sm:py-14",
          isDragging
            ? "border-primary bg-accent/80 shadow-sm"
            : "border-border bg-card hover:border-foreground/25 hover:bg-accent/35",
          error && "border-destructive/60",
          isBusy && "pointer-events-none opacity-95"
        )}
      >
        <span
          className={cn(
            "flex size-12 items-center justify-center rounded-xl border border-border bg-background shadow-xs transition-transform",
            isDragging ? "scale-105" : "group-hover:scale-[1.03]"
          )}
        >
          {isBusy ? (
            <LoaderCircle className="size-5 animate-spin text-primary" />
          ) : (
            <Film className="size-5 text-primary" />
          )}
        </span>

        <div className="space-y-1.5">
          <p className="font-heading text-lg font-medium text-foreground">
            {isBusy ? "Reading video metadata…" : "Drop your video here"}
          </p>
          <p className="text-[15px] text-muted-foreground">
            {isBusy && selectedInfo
              ? `${selectedInfo.name} (${formatFileSize(selectedInfo.size)})`
              : "or click to browse (MP4, MOV, WebM, MKV — H.264 & HEVC)"}
          </p>
        </div>

        {isBusy ? (
          <div className="w-full max-w-xs pt-1">
            <Progress value={progress} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground/85">
            Up to {formatFileSize(MAX_VIDEO_FILE_SIZE_BYTES)} · 2 min max ·
            processed locally in your browser
          </p>
        )}
      </div>

      {error ? (
        <Alert variant="destructive" className="mt-3 text-left">
          <TriangleAlert className="size-4" />
          <AlertTitle>Couldn&apos;t load that video</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
