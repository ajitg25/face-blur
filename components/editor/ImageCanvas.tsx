"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  Eye,
  EyeOff,
  LoaderCircle,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanFace,
  TriangleAlert,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { detectFacesInImage } from "@/lib/face-detection";
import { renderProcessedCanvas } from "@/lib/image-processing";
import { cn } from "@/lib/utils";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  useEditorStore,
} from "@/store/editor-store";

interface DraftBox {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export function ImageCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const pinchActiveRef = useRef(false);
  const emojiDragRef = useRef<{
    faceId: string;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [draftBox, setDraftBox] = useState<DraftBox | null>(null);

  const imageElement = useEditorStore((s) => s.imageElement);
  const imageUrl = useEditorStore((s) => s.imageUrl);
  const imageMetadata = useEditorStore((s) => s.imageMetadata);
  const detectedFaces = useEditorStore((s) => s.detectedFaces);
  const selectedFaceIds = useEditorStore((s) => s.selectedFaceIds);
  const activeFaceId = useEditorStore((s) => s.activeFaceId);

  const blurIntensity = useEditorStore((s) => s.blurIntensity);
  const effectType = useEditorStore((s) => s.effectType);
  const solidColor = useEditorStore((s) => s.solidColor);
  const faceEmoji = useEditorStore((s) => s.faceEmoji);

  const zoomLevel = useEditorStore((s) => s.zoomLevel);
  const zoomMode = useEditorStore((s) => s.zoomMode);
  const showBefore = useEditorStore((s) => s.showBefore);
  const showBoundingBoxes = useEditorStore((s) => s.showBoundingBoxes);
  const isDrawingMode = useEditorStore((s) => s.isDrawingMode);

  const detectionStatus = useEditorStore((s) => s.detectionStatus);
  const detectionError = useEditorStore((s) => s.detectionError);

  const toggleFace = useEditorStore((s) => s.toggleFace);
  const setFaceEmojiScale = useEditorStore((s) => s.setFaceEmojiScale);
  const setFaceEmojiOffset = useEditorStore((s) => s.setFaceEmojiOffset);
  const resetFaceEmoji = useEditorStore((s) => s.resetFaceEmoji);
  const exportStatus = useEditorStore((s) => s.exportStatus);
  const setExportStatus = useEditorStore((s) => s.setExportStatus);
  const clearSession = useEditorStore((s) => s.clearSession);
  const emojiTargetId = useEditorStore((s) => s.emojiTargetId);
  const setEmojiTarget = useEditorStore((s) => s.setEmojiTarget);
  const setActiveFace = useEditorStore((s) => s.setActiveFace);
  const addManualFace = useEditorStore((s) => s.addManualFace);
  const setDrawingMode = useEditorStore((s) => s.setDrawingMode);
  const toggleDrawingMode = useEditorStore((s) => s.toggleDrawingMode);
  const zoomIn = useEditorStore((s) => s.zoomIn);
  const zoomOut = useEditorStore((s) => s.zoomOut);
  const fitToScreen = useEditorStore((s) => s.fitToScreen);
  const setShowBefore = useEditorStore((s) => s.setShowBefore);
  const toggleBoundingBoxes = useEditorStore((s) => s.toggleBoundingBoxes);
  const setDetectionStatus = useEditorStore((s) => s.setDetectionStatus);
  const setDetectedFaces = useEditorStore((s) => s.setDetectedFaces);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      setViewportSize({
        width: Math.max(0, rect.width - 48),
        height: Math.max(0, rect.height - 72),
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Cancel manual box drawing when pressing Escape.
  useEffect(() => {
    if (!isDrawingMode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDraftBox(null);
        setDrawingMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawingMode, setDrawingMode]);

  const naturalWidth = imageMetadata?.width ?? imageElement?.naturalWidth ?? 1;
  const naturalHeight =
    imageMetadata?.height ?? imageElement?.naturalHeight ?? 1;

  const fitScale = useMemo(() => {
    if (viewportSize.width <= 0 || viewportSize.height <= 0) return 1;
    const rawFit = Math.min(
      viewportSize.width / naturalWidth,
      viewportSize.height / naturalHeight
    );
    return Math.min(rawFit, 1.5);
  }, [viewportSize.width, viewportSize.height, naturalWidth, naturalHeight]);

  const effectiveScale = zoomMode === "fit" ? fitScale : zoomLevel;

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      const state = useEditorStore.getState();
      const rect = overlayRef.current?.getBoundingClientRect();
      if (rect && state.effectType === "emoji" && !state.showBefore) {
        const mx = event.clientX - rect.left;
        const my = event.clientY - rect.top;
        const hit = state.detectedFaces.find((f) => {
          if (!state.selectedFaceIds.includes(f.id)) return false;
          const ox = f.emojiOffset?.x ?? 0;
          const oy = f.emojiOffset?.y ?? 0;
          return (
            mx >= (f.box.x + ox - f.box.width * 0.2) * effectiveScale &&
            mx <= (f.box.x + ox + f.box.width * 1.2) * effectiveScale &&
            my >= (f.box.y + oy - f.box.height * 0.2) * effectiveScale &&
            my <= (f.box.y + oy + f.box.height * 1.2) * effectiveScale
          );
        });
        if (hit) {
          const factor = event.deltaY < 0 ? 1.08 : 1 / 1.08;
          state.setFaceEmojiScale(hit.id, (hit.emojiScale ?? 1) * factor);
          return;
        }
      }
      if (event.deltaY < 0) {
        useEditorStore.getState().zoomIn(effectiveScale);
      } else {
        useEditorStore.getState().zoomOut(effectiveScale);
      }
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [effectiveScale]);

  // Two-finger pinch: over a hidden face it resizes that face's emoji,
  // elsewhere it zooms the whole image. One finger keeps native scrolling.
  const pinchStateRef = useRef({ effectiveScale, naturalWidth });
  useEffect(() => {
    pinchStateRef.current = { effectiveScale, naturalWidth };
  }, [effectiveScale, naturalWidth]);

  useEffect(() => {
    const element = containerRef.current;
    const overlay = overlayRef.current;
    if (!element || !overlay) return;

    type Pinch = {
      startDist: number;
      startScale: number;
      faceId: string | null;
      startEmojiScale: number;
    };
    let pinch: Pinch | null = null;

    const dist = (t: TouchList) =>
      Math.hypot(
        t[0].clientX - t[1].clientX,
        t[0].clientY - t[1].clientY
      );

    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) {
        pinch = null;
        pinchActiveRef.current = false;
        return;
      }
      const state = useEditorStore.getState();
      if (state.isDrawingMode) return;
      const { effectiveScale: scale } = pinchStateRef.current;
      const rect = overlay.getBoundingClientRect();
      const mx =
        (event.touches[0].clientX + event.touches[1].clientX) / 2 - rect.left;
      const my =
        (event.touches[0].clientY + event.touches[1].clientY) / 2 - rect.top;

      let faceId: string | null = null;
      let startEmojiScale = 1;
      if (state.effectType === "emoji" && !state.showBefore) {
        for (const face of state.detectedFaces) {
          if (!state.selectedFaceIds.includes(face.id)) continue;
          // Emoji extends beyond the box, so use a generous hit area.
          const padX = face.box.width * 0.4;
          const padY = face.box.height * 0.4;
          const bx = face.box.x + (face.emojiOffset?.x ?? 0);
          const by = face.box.y + (face.emojiOffset?.y ?? 0);
          if (
            mx >= (bx - padX) * scale &&
            mx <= (bx + face.box.width + padX) * scale &&
            my >= (by - padY) * scale &&
            my <= (by + face.box.height + padY) * scale
          ) {
            faceId = face.id;
            startEmojiScale = face.emojiScale ?? 1;
            break;
          }
        }
      }
      pinchActiveRef.current = true;
      pinch = {
        startDist: Math.max(1, dist(event.touches)),
        startScale: scale,
        faceId,
        startEmojiScale,
      };
    };

    const onMove = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2) return;
      event.preventDefault();
      const ratio = dist(event.touches) / pinch.startDist;
      const state = useEditorStore.getState();
      if (pinch.faceId) {
        state.setFaceEmojiScale(pinch.faceId, pinch.startEmojiScale * ratio);
      } else {
        state.setZoomLevel(pinch.startScale * ratio);
      }
    };

    const onEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) {
        pinch = null;
        pinchActiveRef.current = false;
      }
    };

    element.addEventListener("touchstart", onStart, { passive: true });
    element.addEventListener("touchmove", onMove, { passive: false });
    element.addEventListener("touchend", onEnd);
    element.addEventListener("touchcancel", onEnd);
    return () => {
      element.removeEventListener("touchstart", onStart);
      element.removeEventListener("touchmove", onMove);
      element.removeEventListener("touchend", onEnd);
      element.removeEventListener("touchcancel", onEnd);
    };
  }, [imageElement]);

  const displayWidth = Math.max(1, Math.round(naturalWidth * effectiveScale));
  const displayHeight = Math.max(1, Math.round(naturalHeight * effectiveScale));

  const selectedSet = useMemo(
    () => new Set(selectedFaceIds),
    [selectedFaceIds]
  );

  const selectedFaces = useMemo(
    () => detectedFaces.filter((face) => selectedSet.has(face.id)),
    [detectedFaces, selectedSet]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageElement) return;

    const rafId = requestAnimationFrame(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetWidth = Math.min(
        naturalWidth,
        Math.max(1, Math.round(displayWidth * dpr))
      );
      const targetHeight = Math.min(
        naturalHeight,
        Math.max(1, Math.round(displayHeight * dpr))
      );

      renderProcessedCanvas(
        canvas,
        imageElement,
        {
          faces: showBefore ? [] : selectedFaces,
          effect: effectType,
          intensity: blurIntensity,
          solidColor,
          emoji: faceEmoji,
        },
        targetWidth,
        targetHeight
      );
    });

    return () => cancelAnimationFrame(rafId);
  }, [
    imageElement,
    naturalWidth,
    naturalHeight,
    displayWidth,
    displayHeight,
    showBefore,
    selectedFaces,
    effectType,
    blurIntensity,
    solidColor,
    faceEmoji,
  ]);

  const handleRetryDetection = useCallback(async () => {
    if (!imageElement || !imageUrl) return;
    try {
      const faces = await detectFacesInImage(imageElement, (stage) => {
        if (useEditorStore.getState().imageUrl === imageUrl) {
          setDetectionStatus(stage);
        }
      });
      if (useEditorStore.getState().imageUrl === imageUrl) {
        setDetectedFaces(faces);
      }
    } catch (err) {
      if (useEditorStore.getState().imageUrl === imageUrl) {
        setDetectionStatus(
          "error",
          err instanceof Error ? err.message : "Face detection failed."
        );
      }
    }
  }, [imageElement, imageUrl, setDetectedFaces, setDetectionStatus]);

  const getClampedPoint = (clientX: number, clientY: number) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(displayWidth, clientX - rect.left)),
      y: Math.max(0, Math.min(displayHeight, clientY - rect.top)),
    };
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDrawingMode) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const pt = getClampedPoint(event.clientX, event.clientY);
    setDraftBox({
      startX: pt.x,
      startY: pt.y,
      currentX: pt.x,
      currentY: pt.y,
    });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDrawingMode || !draftBox) return;
    const pt = getClampedPoint(event.clientX, event.clientY);
    setDraftBox((prev) =>
      prev ? { ...prev, currentX: pt.x, currentY: pt.y } : null
    );
  };

  const finishDrawing = () => {
    if (!draftBox) return;
    const left = Math.min(draftBox.startX, draftBox.currentX);
    const top = Math.min(draftBox.startY, draftBox.currentY);
    const width = Math.abs(draftBox.currentX - draftBox.startX);
    const height = Math.abs(draftBox.currentY - draftBox.startY);
    setDraftBox(null);

    const srcBox = {
      x: Math.round(left / effectiveScale),
      y: Math.round(top / effectiveScale),
      width: Math.round(width / effectiveScale),
      height: Math.round(height / effectiveScale),
    };

    if (srcBox.width >= 12 && srcBox.height >= 12) {
      addManualFace(srcBox);
      toast.success("Added manual face region.");
    }
  };

  const draftRectStyle = draftBox
    ? {
        left: Math.min(draftBox.startX, draftBox.currentX),
        top: Math.min(draftBox.startY, draftBox.currentY),
        width: Math.abs(draftBox.currentX - draftBox.startX),
        height: Math.abs(draftBox.currentY - draftBox.startY),
      }
    : null;

  const zoomPercent = Math.round(effectiveScale * 100);
  const isBusyDetecting =
    detectionStatus === "loading" || detectionStatus === "detecting";

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-muted/35">
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex flex-col items-center gap-2 px-4">
        {isBusyDetecting ? (
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-border bg-background/95 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm">
            <LoaderCircle className="size-3.5 animate-spin text-primary" />
            <span>
              {detectionStatus === "loading"
                ? "Loading on-device face detector…"
                : "Scanning photo for faces…"}
            </span>
          </div>
        ) : null}

        {isDrawingMode ? (
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-primary/30 bg-background/95 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm">
            <Plus className="size-3.5 text-primary" />
            <span>Click and drag on the photo to add a face · Esc to cancel</span>
            <button
              type="button"
              onClick={() => {
                setDraftBox(null);
                setDrawingMode(false);
              }}
              className="ml-1 inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-muted/80"
            >
              <X className="mr-0.5 size-3" />
              Cancel
            </button>
          </div>
        ) : null}

        {exportStatus === "success" ? (
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-background/95 py-1 pr-1.5 pl-3.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm">
            <span>Downloaded ✓</span>
            <button
              type="button"
              onClick={clearSession}
              className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-3" />
              Edit new photo
            </button>
            <button
              type="button"
              onClick={() => setExportStatus("idle")}
              aria-label="Dismiss"
              className="inline-flex rounded-full p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="size-3" />
            </button>
          </div>
        ) : null}

        {showBefore ? (
          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-border bg-foreground px-3 py-1 text-xs font-medium text-background shadow-sm">
            <Eye className="size-3.5" />
            <span>Showing original image (Before)</span>
          </div>
        ) : null}

        {detectionStatus === "ready" &&
        detectedFaces.length === 0 &&
        !isDrawingMode ? (
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-border bg-background/95 px-3.5 py-2 text-xs text-muted-foreground shadow-sm backdrop-blur-sm">
            <ScanFace className="size-4 shrink-0 text-foreground/70" />
            <span>
              No faces detected automatically. Use <strong>Add face</strong> to
              mark faces manually.
            </span>
          </div>
        ) : null}

        {detectionStatus === "error" ? (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-destructive/40 bg-background/95 px-3.5 py-2 text-xs text-destructive shadow-sm backdrop-blur-sm">
            <TriangleAlert className="size-4 shrink-0" />
            <span>{detectionError || "Face detection failed."}</span>
            <Button
              variant="outline"
              size="xs"
              onClick={() => void handleRetryDetection()}
            >
              <RefreshCw className="size-3" />
              Retry
            </Button>
          </div>
        ) : null}
      </div>

      <div
        ref={containerRef}
        className="flex min-h-0 flex-1 overflow-auto overscroll-contain p-6 pb-20 [touch-action:pan-x_pan-y]"
      >
        <div
          ref={overlayRef}
          className="relative m-auto shrink-0 overflow-hidden rounded-lg border border-border/80 bg-card shadow-sm"
          style={{
            width: displayWidth,
            height: displayHeight,
          }}
        >
          <canvas ref={canvasRef} className="block h-full w-full select-none" />

          {showBoundingBoxes && !showBefore && detectedFaces.length > 0 ? (
            <div
              className={cn(
                "pointer-events-none absolute inset-0",
                isDrawingMode && "opacity-55"
              )}
            >
              {detectedFaces.map((face, index) => {
                const isSelected = selectedSet.has(face.id);
                const isActive = activeFaceId === face.id;

                let left = face.box.x * effectiveScale;
                let top = face.box.y * effectiveScale;
                let width = face.box.width * effectiveScale;
                let height = face.box.height * effectiveScale;

                // Once the emoji is moved/resized, the box follows it so it
                // can always be grabbed again.
                if (
                  isSelected &&
                  effectType === "emoji" &&
                  (face.emojiOffset || (face.emojiScale ?? 1) !== 1)
                ) {
                  const strength = Math.max(0.05, Math.min(1, blurIntensity / 100));
                  const side =
                    Math.max(face.box.width, face.box.height) *
                    (0.9 + strength * 0.65) *
                    (face.emojiScale ?? 1);
                  const cx =
                    face.box.x + face.box.width / 2 + (face.emojiOffset?.x ?? 0);
                  const cy =
                    face.box.y + face.box.height / 2 + (face.emojiOffset?.y ?? 0);
                  left = (cx - side / 2) * effectiveScale;
                  top = (cy - side / 2) * effectiveScale;
                  width = side * effectiveScale;
                  height = side * effectiveScale;
                }

                const canAdjust =
                  isSelected && effectType === "emoji" && !isDrawingMode;
                const emojiScale = face.emojiScale ?? 1;
                const adjusted =
                  emojiScale !== 1 || face.emojiOffset !== undefined;

                const onPointerDown = (
                  event: ReactPointerEvent<HTMLButtonElement>
                ) => {
                  if (!canAdjust || pinchActiveRef.current) return;
                  setEmojiTarget(face.id);
                  event.currentTarget.setPointerCapture(event.pointerId);
                  emojiDragRef.current = {
                    faceId: face.id,
                    pointerId: event.pointerId,
                    startX: event.clientX,
                    startY: event.clientY,
                    originX: face.emojiOffset?.x ?? 0,
                    originY: face.emojiOffset?.y ?? 0,
                    moved: false,
                  };
                };
                const onPointerMove = (
                  event: ReactPointerEvent<HTMLButtonElement>
                ) => {
                  const drag = emojiDragRef.current;
                  if (!drag || drag.pointerId !== event.pointerId) return;
                  if (pinchActiveRef.current) {
                    emojiDragRef.current = null;
                    return;
                  }
                  const dx = event.clientX - drag.startX;
                  const dy = event.clientY - drag.startY;
                  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
                  drag.moved = true;
                  const cx0 = face.box.x + face.box.width / 2;
                  const cy0 = face.box.y + face.box.height / 2;
                  const nx = Math.min(
                    naturalWidth - cx0,
                    Math.max(-cx0, drag.originX + dx / effectiveScale)
                  );
                  const ny = Math.min(
                    naturalHeight - cy0,
                    Math.max(-cy0, drag.originY + dy / effectiveScale)
                  );
                  setFaceEmojiOffset(drag.faceId, nx, ny);
                };
                const onPointerUp = (
                  event: ReactPointerEvent<HTMLButtonElement>
                ) => {
                  const drag = emojiDragRef.current;
                  if (!drag || drag.pointerId !== event.pointerId) return;
                  suppressClickRef.current = drag.moved;
                  emojiDragRef.current = null;
                };
                const stop = (event: { stopPropagation: () => void }) =>
                  event.stopPropagation();

                return (
                  <button
                    key={face.id}
                    type="button"
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={() => {
                      emojiDragRef.current = null;
                    }}
                    onClick={() => {
                      if (suppressClickRef.current) {
                        suppressClickRef.current = false;
                        return;
                      }
                      if (canAdjust) {
                        setEmojiTarget(face.id);
                        return;
                      }
                      toggleFace(face.id);
                    }}
                    onMouseEnter={() => setActiveFace(face.id)}
                    onMouseLeave={() => setActiveFace(null)}
                    aria-label={`Face ${index + 1}, ${isSelected ? "hidden" : "visible"}. Click to toggle.`}
                    aria-pressed={isSelected}
                    style={{ left, top, width, height }}
                    className={cn(
                      canAdjust && "touch-none cursor-move",
                      "group absolute cursor-pointer rounded-md transition-all duration-150 outline-none focus-visible:ring-3 focus-visible:ring-sky-500",
                      isDrawingMode ? "pointer-events-none" : "pointer-events-auto",
                      isSelected
                        ? "border-2 border-primary shadow-[0_0_0_1px_rgba(255,255,255,0.85)]"
                        : "border-2 border-dashed border-white/90 bg-white/5 shadow-[0_0_0_1px_rgba(15,23,42,0.55)] hover:bg-white/15",
                      (isActive || (canAdjust && emojiTargetId === face.id)) &&
                        "z-10 border-sky-500 ring-4 ring-sky-400/40"
                    )}
                  >
                    <span
                      className={cn(
                        "absolute -top-6 left-0 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap shadow-xs transition-opacity",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-background/95 text-foreground ring-1 ring-border",
                        isActive
                          ? "opacity-100"
                          : "opacity-90 group-hover:opacity-100"
                      )}
                    >
                      <span
                        role="button"
                        aria-label={isSelected ? "Show face" : "Hide face"}
                        onPointerDown={stop}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFace(face.id);
                        }}
                        className="inline-flex cursor-pointer"
                      >
                        {isSelected ? (
                          <EyeOff className="size-2.5" />
                        ) : (
                          <Eye className="size-2.5" />
                        )}
                      </span>
                      <span>Face {index + 1}</span>
                      {canAdjust ? (
                        <>
                          <span
                            role="button"
                            aria-label="Smaller emoji"
                            onPointerDown={stop}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEmojiTarget(face.id);
                              setFaceEmojiScale(face.id, emojiScale / 1.15);
                            }}
                            className="ml-0.5 inline-flex size-4 cursor-pointer items-center justify-center rounded bg-white/25 hover:bg-white/40"
                          >
                            <Minus className="size-2.5" />
                          </span>
                          <span
                            role="button"
                            aria-label="Larger emoji"
                            onPointerDown={stop}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEmojiTarget(face.id);
                              setFaceEmojiScale(face.id, emojiScale * 1.15);
                            }}
                            className="inline-flex size-4 cursor-pointer items-center justify-center rounded bg-white/25 hover:bg-white/40"
                          >
                            <Plus className="size-2.5" />
                          </span>
                          <span
                            role="button"
                            aria-label="Remove emoji from this face"
                            title="Remove emoji (face stays visible)"
                            onPointerDown={stop}
                            onClick={(e) => {
                              e.stopPropagation();
                              resetFaceEmoji(face.id);
                              toggleFace(face.id);
                              setEmojiTarget(null);
                            }}
                            className="inline-flex size-4 cursor-pointer items-center justify-center rounded bg-white/25 hover:bg-white/40"
                          >
                            <X className="size-2.5" />
                          </span>
                          {adjusted ? (
                            <span
                              role="button"
                              aria-label="Reset emoji position and size"
                              onPointerDown={stop}
                              onClick={(e) => {
                                e.stopPropagation();
                                resetFaceEmoji(face.id);
                              }}
                              className="inline-flex size-4 cursor-pointer items-center justify-center rounded bg-white/25 hover:bg-white/40"
                            >
                              <RotateCcw className="size-2.5" />
                            </span>
                          ) : null}
                        </>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Manual draw-box overlay */}
          {isDrawingMode ? (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishDrawing}
              onPointerCancel={() => setDraftBox(null)}
              className="absolute inset-0 z-20 cursor-crosshair touch-none bg-primary/[0.03]"
            >
              {draftRectStyle ? (
                <div
                  style={draftRectStyle}
                  className="pointer-events-none absolute rounded-md border-2 border-sky-500 bg-sky-500/15 shadow-[0_0_0_1px_rgba(255,255,255,0.8)]"
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-full border border-border bg-background/95 p-1 shadow-md backdrop-blur-md">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={zoomMode === "custom" && zoomLevel <= MIN_ZOOM}
                  onClick={() => zoomOut(effectiveScale)}
                  aria-label="Zoom out"
                  className="rounded-full"
                >
                  <ZoomOut className="size-3.5" />
                </Button>
              }
            />
            <TooltipContent>Zoom out</TooltipContent>
          </Tooltip>

          <button
            type="button"
            onClick={fitToScreen}
            className="min-w-13 rounded-full px-2 py-1 font-mono text-xs font-medium text-foreground transition-colors hover:bg-muted"
            title="Click to fit image to screen"
          >
            {zoomMode === "fit" ? `Fit · ${zoomPercent}%` : `${zoomPercent}%`}
          </button>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={zoomMode === "custom" && zoomLevel >= MAX_ZOOM}
                  onClick={() => zoomIn(effectiveScale)}
                  aria-label="Zoom in"
                  className="rounded-full"
                >
                  <ZoomIn className="size-3.5" />
                </Button>
              }
            />
            <TooltipContent>Zoom in</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant={zoomMode === "fit" ? "secondary" : "ghost"}
                  size="xs"
                  onClick={fitToScreen}
                  className="rounded-full"
                >
                  <Maximize2 className="size-3" />
                  <span className="hidden sm:inline">Fit</span>
                </Button>
              }
            />
            <TooltipContent>Fit to screen</TooltipContent>
          </Tooltip>

          <div className="mx-1 h-4 w-px bg-border" />

          <div className="flex items-center rounded-full bg-muted p-0.5">
            {(["before", "after"] as const).map((mode) => {
              const active =
                (mode === "before" && showBefore) ||
                (mode === "after" && !showBefore);
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setShowBefore(mode === "before")}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                    active
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant={showBoundingBoxes ? "secondary" : "ghost"}
                  size="xs"
                  onClick={toggleBoundingBoxes}
                  className="rounded-full"
                  aria-pressed={showBoundingBoxes}
                >
                  <ScanFace className="size-3.5" />
                  <span className="hidden sm:inline">Boxes</span>
                </Button>
              }
            />
            <TooltipContent>
              {showBoundingBoxes ? "Hide face boxes" : "Show face boxes"}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant={isDrawingMode ? "default" : "ghost"}
                  size="xs"
                  onClick={toggleDrawingMode}
                  className="rounded-full"
                  aria-pressed={isDrawingMode}
                >
                  <Plus className="size-3.5" />
                  <span>Add face</span>
                </Button>
              }
            />
            <TooltipContent>
              Draw a face box manually if missed
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
