"use client";

import { CheckCheck, LoaderCircle, Plus, ScanFace, XCircle } from "lucide-react";

import { FaceThumbnail } from "@/components/editor/FaceThumbnail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

export function FaceSelector() {
  const detectedFaces = useEditorStore((s) => s.detectedFaces);
  const selectedFaceIds = useEditorStore((s) => s.selectedFaceIds);
  const activeFaceId = useEditorStore((s) => s.activeFaceId);
  const detectionStatus = useEditorStore((s) => s.detectionStatus);
  const isDrawingMode = useEditorStore((s) => s.isDrawingMode);
  const minFaceConfidence = useEditorStore((s) => s.minFaceConfidence);

  const toggleFace = useEditorStore((s) => s.toggleFace);
  const removeFace = useEditorStore((s) => s.removeFace);
  const selectAllFaces = useEditorStore((s) => s.selectAllFaces);
  const deselectAllFaces = useEditorStore((s) => s.deselectAllFaces);
  const setActiveFace = useEditorStore((s) => s.setActiveFace);
  const setMinFaceConfidence = useEditorStore((s) => s.setMinFaceConfidence);
  const toggleDrawingMode = useEditorStore((s) => s.toggleDrawingMode);

  const totalCount = detectedFaces.length;
  const selectedCount = selectedFaceIds.length;
  const isDetecting =
    detectionStatus === "loading" || detectionStatus === "detecting";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Section 1: Detection summary */}
      <div className="space-y-3 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              Detected faces
            </h2>
            <Badge variant="secondary" className="font-mono text-[11px]">
              {totalCount}
            </Badge>
          </div>

          <Button
            variant={isDrawingMode ? "default" : "outline"}
            size="xs"
            onClick={toggleDrawingMode}
            aria-pressed={isDrawingMode}
          >
            <Plus className="size-3.5" />
            <span>{isDrawingMode ? "Drawing…" : "Add face"}</span>
          </Button>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {selectedCount} of {totalCount} hidden
          </span>
          {isDrawingMode ? (
            <span className="font-medium text-primary">
              Drag on photo to mark
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={selectAllFaces}
            disabled={totalCount === 0 || selectedCount === totalCount}
            className="w-full"
          >
            <CheckCheck className="size-3.5" />
            Select all
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={deselectAllFaces}
            disabled={totalCount === 0 || selectedCount === 0}
            className="w-full"
          >
            <XCircle className="size-3.5" />
            Deselect all
          </Button>
        </div>

        {/* Instant confidence sensitivity filter */}
        <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-foreground">
              Detection filter
            </span>
            <span className="font-mono text-muted-foreground">
              {Math.round(minFaceConfidence * 100)}% min confidence
            </span>
          </div>

          <Slider
            min={38}
            max={88}
            step={1}
            disabled={isDetecting}
            value={[Math.round(minFaceConfidence * 100)]}
            onValueChange={(val) => {
              const next = Array.isArray(val) ? val[0] : val;
              if (typeof next === "number") {
                setMinFaceConfidence(next / 100);
              }
            }}
          />

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { label: "Sensitive", value: 0.42 },
                { label: "Balanced", value: 0.55 },
                { label: "Strict", value: 0.72 },
              ] as const
            ).map((preset) => {
              const active = Math.abs(minFaceConfidence - preset.value) < 0.02;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isDetecting}
                  onClick={() => setMinFaceConfidence(preset.value)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                    active
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border/70 bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 2: Individual faces */}
      <ScrollArea className="min-h-0 flex-1 px-4 pb-3">
        {isDetecting ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
            <LoaderCircle className="size-5 animate-spin text-primary" />
            <p className="text-xs font-medium text-foreground">
              Detecting faces locally…
            </p>
            <p className="text-xs text-muted-foreground">
              Scanning multi-scale regions in WebAssembly
            </p>
          </div>
        ) : totalCount === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/25 px-4 py-8 text-center">
            <ScanFace className="size-5 text-muted-foreground" />
            <p className="text-xs font-medium text-foreground">
              No faces found automatically
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              Click <strong>Add face</strong> above and drag over any face to
              mark it manually.
            </p>
          </div>
        ) : (
          <div className="space-y-2 py-0.5">
            {detectedFaces.map((face, index) => (
              <FaceThumbnail
                key={face.id}
                face={face}
                index={index}
                isSelected={selectedFaceIds.includes(face.id)}
                isActive={activeFaceId === face.id}
                onToggle={toggleFace}
                onRemove={face.isManual ? removeFace : undefined}
                onHoverChange={setActiveFace}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
