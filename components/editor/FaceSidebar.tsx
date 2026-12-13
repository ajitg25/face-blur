"use client";

import { useState } from "react";

import { ExportPanel } from "@/components/shared/ExportPanel";
import { FaceListPanel } from "@/components/shared/FaceListPanel";
import type { FaceListEntry } from "@/components/shared/FaceListPanel";
import { MaskStylePanel } from "@/components/shared/MaskStylePanel";
import type { StyleScope } from "@/components/shared/MaskStylePanel";
import { Separator } from "@/components/ui/separator";
import { resolveFaceStyle } from "@/lib/image-processing";
import { formatDimensions } from "@/lib/image-utils";
import { describeMaskStyle } from "@/lib/mask-presets";
import { useEditorStore } from "@/store/editor-store";
import type { ExportFormat, MaskStyle } from "@/types/editor";

const IMAGE_FORMATS = ["png", "jpeg"] as const satisfies readonly ExportFormat[];
const IMAGE_FILTER_PRESETS = [
  { label: "Sensitive", value: 0.45 },
  { label: "Balanced", value: 0.7 },
  { label: "Strict", value: 0.8 },
] as const;

export function FaceSidebar() {
  const [scope, setScope] = useState<StyleScope>("all");
  const [format, setFormat] = useState<ExportFormat>("png");

  const imageElement = useEditorStore((s) => s.imageElement);
  const imageMetadata = useEditorStore((s) => s.imageMetadata);
  const faces = useEditorStore((s) => s.detectedFaces);
  const selectedFaceIds = useEditorStore((s) => s.selectedFaceIds);
  const activeFaceId = useEditorStore((s) => s.activeFaceId);
  const focusedFaceId = useEditorStore((s) => s.focusedFaceId);
  const detectionStatus = useEditorStore((s) => s.detectionStatus);
  const isDrawingMode = useEditorStore((s) => s.isDrawingMode);
  const minFaceConfidence = useEditorStore((s) => s.minFaceConfidence);
  const exportStatus = useEditorStore((s) => s.exportStatus);
  const effect = useEditorStore((s) => s.effectType);
  const intensity = useEditorStore((s) => s.blurIntensity);
  const solidColor = useEditorStore((s) => s.solidColor);
  const emoji = useEditorStore((s) => s.faceEmoji);

  const toggleFace = useEditorStore((s) => s.toggleFace);
  const removeFace = useEditorStore((s) => s.removeFace);
  const selectAllFaces = useEditorStore((s) => s.selectAllFaces);
  const deselectAllFaces = useEditorStore((s) => s.deselectAllFaces);
  const setActiveFace = useEditorStore((s) => s.setActiveFace);
  const setFocusedFace = useEditorStore((s) => s.setFocusedFace);
  const setMinFaceConfidence = useEditorStore((s) => s.setMinFaceConfidence);
  const toggleDrawingMode = useEditorStore((s) => s.toggleDrawingMode);
  const updateFaceStyle = useEditorStore((s) => s.updateFaceStyle);
  const updateAllFacesStyle = useEditorStore((s) => s.updateAllFacesStyle);
  const setFaceEmojiScale = useEditorStore((s) => s.setFaceEmojiScale);
  const resetFaceEmoji = useEditorStore((s) => s.resetFaceEmoji);
  const exportImage = useEditorStore((s) => s.exportImage);
  const copyImage = useEditorStore((s) => s.copyImage);

  const allStyle: MaskStyle = { effect, intensity, solidColor, emoji };
  const focusedIndex = Math.max(
    0,
    faces.findIndex((f) => f.id === focusedFaceId)
  );
  const focused = faces[focusedIndex] ?? null;
  const focusedLabel = focused ? `Face ${focusedIndex + 1}` : null;
  const focusedStyle = focused
    ? resolveFaceStyle(allStyle, focused.style)
    : allStyle;
  const editingFace = scope === "face" && focused !== null;

  const entries: FaceListEntry[] = faces.map((face, index) => {
    const confidence = Math.round(face.confidence * 100);
    return {
      id: face.id,
      label: `Face ${index + 1}`,
      thumbnail: face.thumbnail,
      hidden: selectedFaceIds.includes(face.id),
      styleLabel: describeMaskStyle(resolveFaceStyle(allStyle, face.style)),
      removable: face.isManual,
      badge: face.isManual ? (
        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
          Manual
        </span>
      ) : confidence > 0 ? (
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {confidence}%
        </span>
      ) : null,
    };
  });

  return (
    <aside
      aria-label="Face selection and mask controls"
      className="flex h-full w-full flex-col overflow-y-auto bg-card"
    >
      <FaceListPanel
        entries={entries}
        focusedId={focusedFaceId}
        hoveredId={activeFaceId}
        isDetecting={
          detectionStatus === "loading" || detectionStatus === "detecting"
        }
        detectingTitle="Detecting faces locally…"
        detectingHint="Faces will appear here automatically."
        mediaNoun="photo"
        isAdding={isDrawingMode}
        onToggleAdd={toggleDrawingMode}
        onSelectAll={selectAllFaces}
        onDeselectAll={deselectAllFaces}
        onToggleHidden={toggleFace}
        onFocus={setFocusedFace}
        onHover={setActiveFace}
        onRemove={removeFace}
        filter={{
          value: minFaceConfidence,
          min: 0.38,
          max: 0.88,
          presets: IMAGE_FILTER_PRESETS,
          onChange: setMinFaceConfidence,
        }}
      />
      <Separator />
      <MaskStylePanel
        style={editingFace ? focusedStyle : allStyle}
        onChange={(patch) =>
          editingFace
            ? updateFaceStyle(focused.id, patch)
            : updateAllFacesStyle(patch)
        }
        scope={scope}
        onScopeChange={(next) => {
          setScope(next);
          if (next === "face" && focused) setFocusedFace(focused.id);
        }}
        focusedLabel={faces.length > 1 ? focusedLabel : null}
        emojiPlacement={
          focused && focusedLabel && focusedStyle.effect === "emoji"
            ? {
                label: focusedLabel,
                scale: focused.emojiScale ?? 1,
                adjusted:
                  (focused.emojiScale ?? 1) !== 1 ||
                  focused.emojiOffset !== undefined,
                onScaleChange: (scale) => setFaceEmojiScale(focused.id, scale),
                onReset: () => resetFaceEmoji(focused.id),
              }
            : null
        }
        mediaNoun="photo"
      />
      <Separator />
      <ExportPanel
        formats={IMAGE_FORMATS}
        format={format}
        onFormatChange={setFormat}
        onDownload={() => void exportImage(format)}
        onCopy={() => void copyImage()}
        disabled={!imageElement}
        busy={exportStatus === "exporting"}
        info={
          imageMetadata
            ? formatDimensions(imageMetadata.width, imageMetadata.height)
            : undefined
        }
        note="Processed locally in your browser. Keeps the original resolution and strips EXIF metadata."
      />
    </aside>
  );
}
