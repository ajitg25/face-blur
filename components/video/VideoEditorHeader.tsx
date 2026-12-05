"use client";

import { useRef } from "react";
import type { ChangeEvent } from "react";
import Link from "next/link";
import {
  Download,
  Film,
  LoaderCircle,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDimensions } from "@/lib/image-utils";
import {
  ACCEPTED_VIDEO_ACCEPT_ATTR,
  formatDuration,
  formatVideoCodecLabel,
} from "@/lib/video-utils";
import { useVideoStore } from "@/store/video-store";

interface VideoEditorHeaderProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function VideoEditorHeader({
  isSidebarOpen,
  onToggleSidebar,
}: VideoEditorHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const metadata = useVideoStore((s) => s.metadata);
  const detectionStatus = useVideoStore((s) => s.detectionStatus);
  const exportStatus = useVideoStore((s) => s.exportStatus);
  const exportFormat = useVideoStore((s) => s.exportFormat);
  const loadVideo = useVideoStore((s) => s.loadVideo);
  const startExport = useVideoStore((s) => s.startExport);
  const resetVideoSettings = useVideoStore((s) => s.resetVideoSettings);
  const setHomeMode = useVideoStore((s) => s.setHomeMode);

  const isBusy =
    detectionStatus === "extracting" ||
    detectionStatus === "detecting" ||
    detectionStatus === "tracking" ||
    exportStatus === "exporting";

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      await loadVideo(file);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load video."
      );
    }
  };

  const handleQuickExport = async () => {
    if (!metadata || exportStatus === "exporting") return;
    await startExport(exportFormat);
  };

  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur-sm sm:px-5">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_VIDEO_ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => void handleFileChange(e)}
      />

      <div className="flex min-w-0 items-center gap-3">
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                href="/"
                className="rounded-lg p-1 outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label="Return to Maskit home"
              >
                <Logo size="sm" />
              </Link>
            }
          />
          <TooltipContent side="bottom">Back to home</TooltipContent>
        </Tooltip>

        <Link
          href="/"
          onClick={() => setHomeMode("image")}
          className="hidden rounded-md border border-border/80 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
        >
          Image Mode
        </Link>

        {metadata ? (
          <div className="hidden min-w-0 items-center gap-2 border-l border-border pl-3 md:flex">
            <span className="max-w-44 truncate text-sm font-medium text-foreground lg:max-w-60">
              {metadata.name}
            </span>
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {formatDimensions(metadata.width, metadata.height)}
            </span>
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {formatDuration(metadata.duration)}
            </span>
            {formatVideoCodecLabel(metadata.codec) ? (
              <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                {formatVideoCodecLabel(metadata.codec)}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <ThemeToggle />

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  resetVideoSettings();
                  toast.info("Reset person selection and mask settings.");
                }}
                disabled={!metadata || exportStatus === "exporting"}
              >
                <RotateCcw className="size-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </Button>
            }
          />
          <TooltipContent side="bottom">
            Select all people &amp; restore default masks
          </TooltipContent>
        </Tooltip>

        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={isBusy}
        >
          {detectionStatus === "extracting" ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <Film className="size-3.5" />
          )}
          <span className="hidden xs:inline sm:inline">New video</span>
        </Button>

        <Button
          size="sm"
          onClick={() => void handleQuickExport()}
          disabled={!metadata || isBusy}
          className="shadow-xs"
        >
          {exportStatus === "exporting" ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <Download className="size-3.5" />
          )}
          <span>Export</span>
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggleSidebar}
          className="hidden md:inline-flex lg:hidden"
          aria-label={isSidebarOpen ? "Hide sidebar" : "Show sidebar"}
        >
          {isSidebarOpen ? (
            <PanelRightClose className="size-4" />
          ) : (
            <PanelRightOpen className="size-4" />
          )}
        </Button>
      </div>
    </header>
  );
}
