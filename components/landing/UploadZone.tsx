"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, KeyboardEvent } from "react";
import { CloudUpload, ImageIcon, LoaderCircle, TriangleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useImageUpload } from "@/hooks/use-image-upload";
import {
  ACCEPTED_IMAGE_ACCEPT_ATTR,
  MAX_IMAGE_FILE_SIZE_BYTES,
  formatDimensions,
  formatFileSize,
} from "@/lib/image-utils";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

export function UploadZone() {
  const { isProcessingFile, uploadProgress, uploadError, clearError, processFile } =
    useImageUpload();
  const imageMetadata = useEditorStore((s) => s.imageMetadata);

  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileInfo, setSelectedFileInfo] = useState<{
    name: string;
    size: number;
  } | null>(null);

  const openPicker = useCallback(() => {
    if (!isProcessingFile) inputRef.current?.click();
  }, [isProcessingFile]);

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      clearError();
      setSelectedFileInfo({ name: file.name, size: file.size });
      const ok = await processFile(file);
      if (!ok) {
        setSelectedFileInfo(null);
      }
    },
    [clearError, processFile]
  );

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (useEditorStore.getState().imageMetadata) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            void handleFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFile]);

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
        accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
        className="hidden"
        onChange={handleInputChange}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload an image to blur faces"
        aria-busy={isProcessingFile}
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
          uploadError && "border-destructive/60",
          isProcessingFile && "pointer-events-none opacity-95"
        )}
      >
        <span
          className={cn(
            "flex size-12 items-center justify-center rounded-xl border border-border bg-background shadow-xs transition-transform",
            isDragging ? "scale-105" : "group-hover:scale-[1.03]"
          )}
        >
          {isProcessingFile ? (
            <LoaderCircle className="size-5 animate-spin text-primary" />
          ) : (
            <CloudUpload className="size-5 text-primary" />
          )}
        </span>

        <div className="space-y-1.5">
          <p className="font-heading text-lg font-medium text-foreground">
            {isProcessingFile ? "Reading image locally…" : "Drop your photo here"}
          </p>
          <p className="text-[15px] text-muted-foreground">
            {isProcessingFile
              ? selectedFileInfo
                ? `${selectedFileInfo.name} (${formatFileSize(selectedFileInfo.size)})`
                : "Decoding dimensions in your browser"
              : "or click to browse — JPG, JPEG, PNG, or WebP"}
          </p>
        </div>

        {isProcessingFile ? (
          <div className="w-full max-w-xs pt-1">
            <Progress value={uploadProgress} />
          </div>
        ) : imageMetadata ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-sm text-muted-foreground">
            <ImageIcon className="size-3.5 text-primary" />
            <span className="max-w-44 truncate font-medium text-foreground">
              {imageMetadata.name}
            </span>
            <span>·</span>
            <span className="font-mono">
              {formatDimensions(imageMetadata.width, imageMetadata.height)}
            </span>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground/85">
            Up to {formatFileSize(MAX_IMAGE_FILE_SIZE_BYTES)} · paste from clipboard or
            drag &amp; drop
          </p>
        )}
      </div>

      {uploadError ? (
        <Alert variant="destructive" className="mt-3 text-left">
          <TriangleAlert className="size-4" />
          <AlertTitle>Couldn&apos;t load that file</AlertTitle>
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
