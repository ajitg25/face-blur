"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { exportProcessedImage } from "@/lib/image-export";
import { formatDimensions } from "@/lib/image-utils";
import { useEditorStore } from "@/store/editor-store";
import type { ExportFormat } from "@/types/editor";

export function ExportControls() {
  const [activeFormat, setActiveFormat] = useState<ExportFormat | null>(null);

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

  const handleExport = async (format: ExportFormat) => {
    if (!imageElement || !imageMetadata || exportStatus === "exporting") return;

    setActiveFormat(format);
    setExportStatus("exporting");

    try {
      const selectedFaces = detectedFaces.filter((face) =>
        selectedFaceIds.includes(face.id)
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
        format,
        imageMetadata.name
      );

      setExportStatus("success");
      toast.success(
        `Exported ${result.filename} (${formatDimensions(result.width, result.height)})`
      );
    } catch (err) {
      setExportStatus("error");
      toast.error(
        err instanceof Error ? err.message : "Failed to export image."
      );
    } finally {
      setActiveFormat(null);
    }
  };

  const isExporting = exportStatus === "exporting";

  return (
    <div className="space-y-3 bg-muted/20 px-4 py-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-xs font-semibold tracking-wide text-foreground">
          Export
        </h3>
        {imageMetadata ? (
          <span className="font-mono text-[11px] text-muted-foreground">
            {formatDimensions(imageMetadata.width, imageMetadata.height)}
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          onClick={() => void handleExport("png")}
          disabled={!imageElement || isExporting}
          className="w-full shadow-xs"
        >
          {isExporting && activeFormat === "png" ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <Download className="size-3.5" />
          )}
          Download PNG
        </Button>

        <Button
          variant="outline"
          onClick={() => void handleExport("jpeg")}
          disabled={!imageElement || isExporting}
          className="w-full"
        >
          {isExporting && activeFormat === "jpeg" ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <Download className="size-3.5" />
          )}
          Download JPEG
        </Button>
      </div>

      <p className="text-[11px] leading-4 text-muted-foreground">
        Preserves original resolution and strips EXIF metadata locally.
      </p>
    </div>
  );
}
