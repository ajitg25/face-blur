"use client";

import { useRouter } from "next/navigation";
import { Film } from "lucide-react";
import { toast } from "sonner";

import { EditorHeaderShell } from "@/components/shared/EditorHeaderShell";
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
  const router = useRouter();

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

  const codecLabel = metadata ? formatVideoCodecLabel(metadata.codec) : null;

  return (
    <EditorHeaderShell
      onHome={() => router.push("/")}
      switchModeLabel="Image Mode"
      onSwitchMode={() => {
        setHomeMode("image");
        router.push("/");
      }}
      fileName={metadata?.name}
      fileChips={
        metadata
          ? [
              formatDimensions(metadata.width, metadata.height),
              formatDuration(metadata.duration),
              ...(codecLabel ? [codecLabel] : []),
            ]
          : []
      }
      onReset={() => {
        resetVideoSettings();
        toast.info("Reset faces and mask settings.");
      }}
      resetDisabled={!metadata || exportStatus === "exporting"}
      mediaNoun="video"
      newIcon={<Film className="size-3.5" />}
      accept={ACCEPTED_VIDEO_ACCEPT_ATTR}
      onFile={(file) => {
        loadVideo(file).catch((error: unknown) => {
          toast.error(
            error instanceof Error ? error.message : "Failed to load video."
          );
        });
      }}
      newBusy={detectionStatus === "extracting"}
      newDisabled={isBusy}
      onDownload={() => void startExport(exportFormat)}
      downloadDisabled={!metadata || isBusy}
      downloadBusy={exportStatus === "exporting"}
      isSidebarOpen={isSidebarOpen}
      onToggleSidebar={onToggleSidebar}
    />
  );
}
