"use client";

import { ImagePlus } from "lucide-react";
import { toast } from "sonner";

import { EditorHeaderShell } from "@/components/shared/EditorHeaderShell";
import { useImageUpload } from "@/hooks/use-image-upload";
import { ACCEPTED_IMAGE_ACCEPT_ATTR, formatDimensions } from "@/lib/image-utils";
import { useEditorStore } from "@/store/editor-store";
import { useVideoStore } from "@/store/video-store";

interface EditorHeaderProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function EditorHeader({ isSidebarOpen, onToggleSidebar }: EditorHeaderProps) {
  const { processFile, isProcessingFile } = useImageUpload();

  const imageElement = useEditorStore((s) => s.imageElement);
  const imageMetadata = useEditorStore((s) => s.imageMetadata);
  const exportStatus = useEditorStore((s) => s.exportStatus);
  const exportImage = useEditorStore((s) => s.exportImage);
  const resetSettings = useEditorStore((s) => s.resetSettings);
  const clearSession = useEditorStore((s) => s.clearSession);
  const setHomeMode = useVideoStore((s) => s.setHomeMode);

  return (
    <EditorHeaderShell
      onHome={() => {
        setHomeMode("image");
        clearSession();
      }}
      switchModeLabel="Video Mode"
      onSwitchMode={() => {
        setHomeMode("video");
        clearSession();
      }}
      fileName={imageMetadata?.name}
      fileChips={
        imageMetadata
          ? [formatDimensions(imageMetadata.width, imageMetadata.height)]
          : []
      }
      onReset={() => {
        resetSettings();
        toast.info("Reset faces and mask settings.");
      }}
      resetDisabled={!imageElement}
      mediaNoun="photo"
      newIcon={<ImagePlus className="size-3.5" />}
      accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
      onFile={(file) => void processFile(file)}
      newBusy={isProcessingFile}
      newDisabled={isProcessingFile}
      onDownload={() => void exportImage("png")}
      downloadDisabled={!imageElement || exportStatus === "exporting"}
      downloadBusy={exportStatus === "exporting"}
      isSidebarOpen={isSidebarOpen}
      onToggleSidebar={onToggleSidebar}
    />
  );
}
