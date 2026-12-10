"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  Eye,
  LoaderCircle,
  Maximize2,
  Plus,
  RefreshCw,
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
import { DownloadedBanner } from "@/components/shared/DownloadedBanner";
import { FaceOverlayBox } from "@/components/shared/FaceOverlayBox";
import { useEmojiGestures } from "@/hooks/use-emoji-gestures";
import {
  getEmojiCoverRect,
  renderProcessedCanvas,
  resolveFaceStyle,
} from "@/lib/image-processing";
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
  const focusedFaceId = useEditorStore((s) => s.focusedFaceId);
  const setFocusedFace = useEditorStore((s) => s.setFocusedFace);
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

  const allStyle = useMemo(
    () => ({ effect: effectType, intensity: blurIntensity, solidColor, emoji: faceEmoji }),
    [effectType, blurIntensity, solidColor, faceEmoji]
  );

  // One entry per face box drawn over the canvas, in overlay pixels.
  const overlayItems = useMemo(
    () =>
      detectedFaces.map((face, index) => {
        const hidden = selectedSet.has(face.id);
        const style = resolveFaceStyle(allStyle, face.style);
        const canAdjust = hidden && style.effect === "emoji" && !isDrawingMode;
        const adjusted =
          (face.emojiScale ?? 1) !== 1 || face.emojiOffset !== undefined;
        // Once the emoji is moved/resized, the box follows it so it can
        // always be grabbed again.
        const box =
          canAdjust && adjusted
            ? getEmojiCoverRect(
                face.box,
                style.intensity,
                face.emojiScale ?? 1,
                face.emojiOffset?.x ?? 0,
                face.emojiOffset?.y ?? 0
              )
            : face.box;
        return {
          face,
          label: `Face ${index + 1}`,
          hidden,
          canAdjust,
          adjusted,
          left: box.x * effectiveScale,
          top: box.y * effectiveScale,
          width: box.width * effectiveScale,
          height: box.height * effectiveScale,
        };
      }),
    [detectedFaces, selectedSet, allStyle, isDrawingMode, effectiveScale]
  );

  // Ctrl/Cmd+scroll or pinch: over an emoji resizes it, elsewhere zooms.
  const pinchActiveRef = useEmojiGestures({
    listenRef: containerRef,
    coordsRef: overlayRef,
    enabled: !showBefore && !isDrawingMode,
    getTargets: () =>
      overlayItems
        .filter((o) => o.canAdjust)
        .map((o) => ({
          id: o.face.id,
          left: o.left,
          top: o.top,
          width: o.width,
          height: o.height,
          scale: o.face.emojiScale ?? 1,
        })),
    setScale: setFaceEmojiScale,
    onWheelMiss: (event) => {
      event.preventDefault();
      if (event.deltaY < 0) zoomIn(effectiveScale);
      else zoomOut(effectiveScale);
    },
    onPinchMiss: () => {
      if (useEditorStore.getState().isDrawingMode) return null;
      const startScale = effectiveScale;
      return (ratio) => useEditorStore.getState().setZoomLevel(startScale * ratio);
    },
    attachKey: imageElement,
  });
  const dragOriginRef = useRef({ x: 0, y: 0 });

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
          <DownloadedBanner
            newLabel="Edit new photo"
            onNew={clearSession}
            onDismiss={() => setExportStatus("idle")}
          />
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
              {overlayItems.map(
                ({ face, label, hidden, canAdjust, adjusted, left, top, width, height }) => (
                  <FaceOverlayBox
                    key={face.id}
                    left={left}
                    top={top}
                    width={width}
                    height={height}
                    label={label}
                    hidden={hidden}
                    highlighted={
                      activeFaceId === face.id || focusedFaceId === face.id
                    }
                    disabled={isDrawingMode}
                    canAdjust={canAdjust}
                    adjusted={adjusted}
                    emojiScale={face.emojiScale ?? 1}
                    pinchActiveRef={pinchActiveRef}
                    onFocus={() => setFocusedFace(face.id)}
                    onToggleHidden={() => toggleFace(face.id)}
                    onHover={(on) => setActiveFace(on ? face.id : null)}
                    onDragStart={() => {
                      dragOriginRef.current = {
                        x: face.emojiOffset?.x ?? 0,
                        y: face.emojiOffset?.y ?? 0,
                      };
                    }}
                    onDragMove={(dx, dy) => {
                      // Keep the emoji center inside the photo.
                      const cx0 = face.box.x + face.box.width / 2;
                      const cy0 = face.box.y + face.box.height / 2;
                      const origin = dragOriginRef.current;
                      setFaceEmojiOffset(
                        face.id,
                        Math.min(naturalWidth - cx0, Math.max(-cx0, origin.x + dx / effectiveScale)),
                        Math.min(naturalHeight - cy0, Math.max(-cy0, origin.y + dy / effectiveScale))
                      );
                    }}
                    onEmojiScale={(scale) => setFaceEmojiScale(face.id, scale)}
                    onEmojiReset={() => resetFaceEmoji(face.id)}
                  />
                )
              )}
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
