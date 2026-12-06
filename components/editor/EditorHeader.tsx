"use client";

import { useRef } from "react";
import type { ChangeEvent } from "react";
import {
  Download,
  ImagePlus,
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
import { useImageUpload } from "@/hooks/use-image-upload";
import { exportProcessedImage } from "@/lib/image-export";
import {
  ACCEPTED_IMAGE_ACCEPT_ATTR,
  formatDimensions,
} from "@/lib/image-utils";
import { useEditorStore } from "@/store/editor-store";
import { useVideoStore } from "@/store/video-store";

interface EditorHeaderProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function EditorHeader({
  isSidebarOpen,
  onToggleSidebar,
}: EditorHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { processFile, isProcessingFile } = useImageUpload();

  const imageElement = useEditorStore((s) => s.imageElement);
  const imageMetadata = useEditorStore((s) => s.imageMetadata);
  const detectedFaces = useEditorStore((s) => s.detectedFaces);
  const selectedFaceIds = useEditorStore((s) => s.selectedFaceIds);
  const effectType = useEditorStore((s) => s.effectType);
  const blurIntensity = useEditorStore((s) => s.blurIntensity);
  const solidColor = useEditorStore((s) => s.solidColor);
  const faceEmoji = useEditorStore((s) => s.faceEmoji);
  const exportStatus = useEditorStore((s) => s.exportStatus);

  const setExportStatus = useEditorStore((s) => s.setExportStatus);
  const resetSettings = useEditorStore((s) => s.resetSettings);
  const clearSession = useEditorStore((s) => s.clearSession);
  const setHomeMode = useVideoStore((s) => s.setHomeMode);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      void processFile(file);
    }
  };

  const handleQuickDownload = async () => {
    if (!imageElement || !imageMetadata || exportStatus === "exporting") return;
    setExportStatus("exporting");

    try {
      const selectedFaces = detectedFaces.filter((f) =>
        selectedFaceIds.includes(f.id)
      );
      const result = await exportProcessedImage(
        imageElement,
        {
          faces: selectedFaces,
          effect: effectType,
          intensity: blurIntensity,
          solidColor,
          emoji: faceEmoji,
        },
        "png",
        imageMetadata.name
      );
      setExportStatus("success");
      toast.success(`Downloaded ${result.filename}`);
    } catch (err) {
      setExportStatus("error");
      toast.error(
        err instanceof Error ? err.message : "Failed to export image."
      );
    }
  };

  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur-sm sm:px-5">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex min-w-0 items-center gap-3">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={() => {
                  setHomeMode("image");
                  clearSession();
                }}
                className="rounded-lg p-1 outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label="Return to Maskit home"
              >
                <Logo size="sm" />
              </button>
            }
          />
          <TooltipContent side="bottom">Back to home</TooltipContent>
        </Tooltip>

        <button
          type="button"
          onClick={() => {
            setHomeMode("video");
            clearSession();
          }}
          className="hidden rounded-md border border-border/80 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
        >
          Video Mode
        </button>

        {imageMetadata ? (
          <div className="hidden min-w-0 items-center gap-2 border-l border-border pl-3 sm:flex">
            <span className="max-w-44 truncate text-sm font-medium text-foreground lg:max-w-64">
              {imageMetadata.name}
            </span>
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {formatDimensions(imageMetadata.width, imageMetadata.height)}
            </span>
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
                  resetSettings();
                  toast.info("Reset selection and blur settings.");
                }}
                disabled={!imageElement}
              >
                <RotateCcw className="size-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </Button>
            }
          />
          <TooltipContent side="bottom">
            Restore all faces &amp; default settings
          </TooltipContent>
        </Tooltip>

        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessingFile}
        >
          {isProcessingFile ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <ImagePlus className="size-3.5" />
          )}
          <span className="sm:hidden">New</span>
          <span className="hidden sm:inline">New image</span>
        </Button>

        <Button
          size="sm"
          onClick={() => void handleQuickDownload()}
          disabled={!imageElement || exportStatus === "exporting"}
          className="shadow-xs"
        >
          {exportStatus === "exporting" ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <Download className="size-3.5" />
          )}
          <span>Download</span>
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
