"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  PlusSquare,
  RotateCcw,
  RotateCw,
  ScanFace,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DownloadedBanner } from "@/components/shared/DownloadedBanner";
import { FaceOverlayBox } from "@/components/shared/FaceOverlayBox";
import { useEmojiGestures } from "@/hooks/use-emoji-gestures";
import {
  getEmojiCoverRect,
  renderFrameWithFaceMasks,
} from "@/lib/image-processing";
import { MediabunnyFallbackPlayer } from "@/lib/mediabunny-player";
import {
  buildPersonMaskItem,
  getPersonEmojiOffsetPx,
  getPersonObservationAtTime,
} from "@/lib/video-tracking";
import {
  createCanvasFaceThumbnail,
  formatTimestampPrecise,
} from "@/lib/video-utils";
import { cn } from "@/lib/utils";
import { useVideoStore } from "@/store/video-store";
import type { FaceBox } from "@/types/face";

interface DrawRect {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

const PLAYBACK_RATES = [0.5, 1, 1.5, 2] as const;

export function VideoPlayerCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const thumbCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackPlayerRef = useRef<MediabunnyFallbackPlayer | null>(null);
  const lastVideoReportedTimeRef = useRef<number>(0);

  const file = useVideoStore((s) => s.file);
  const videoUrl = useVideoStore((s) => s.videoUrl);
  const metadata = useVideoStore((s) => s.metadata);
  const people = useVideoStore((s) => s.people);
  const activePersonId = useVideoStore((s) => s.activePersonId);
  const detectionStatus = useVideoStore((s) => s.detectionStatus);
  const detectionProgress = useVideoStore((s) => s.detectionProgress);
  const detectionError = useVideoStore((s) => s.detectionError);
  const currentTime = useVideoStore((s) => s.currentTime);
  const isPlaying = useVideoStore((s) => s.isPlaying);
  const playbackRate = useVideoStore((s) => s.playbackRate);
  const showBefore = useVideoStore((s) => s.showBefore);
  const showBoxes = useVideoStore((s) => s.showBoxes);
  const manualMode = useVideoStore((s) => s.manualMode);

  const setCurrentTime = useVideoStore((s) => s.setCurrentTime);
  const setIsPlaying = useVideoStore((s) => s.setIsPlaying);
  const setPlaybackRate = useVideoStore((s) => s.setPlaybackRate);
  const toggleBeforeAfter = useVideoStore((s) => s.toggleBeforeAfter);
  const toggleBoxes = useVideoStore((s) => s.toggleBoxes);
  const setManualMode = useVideoStore((s) => s.setManualMode);
  const setActivePerson = useVideoStore((s) => s.setActivePerson);
  const addManualObservation = useVideoStore((s) => s.addManualObservation);
  const cancelDetection = useVideoStore((s) => s.cancelDetection);
  const togglePerson = useVideoStore((s) => s.togglePerson);
  const exportStatus = useVideoStore((s) => s.exportStatus);
  const clearVideoSession = useVideoStore((s) => s.clearVideoSession);
  const dismissExportStatus = useVideoStore((s) => s.dismissExportStatus);
  const setPersonEmojiScale = useVideoStore((s) => s.setPersonEmojiScale);
  const setPersonEmojiOffset = useVideoStore((s) => s.setPersonEmojiOffset);
  const resetPersonEmoji = useVideoStore((s) => s.resetPersonEmoji);
  const retryDetection = useVideoStore((s) => s.retryDetection);

  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [renderTickTime, setRenderTickTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [drawRect, setDrawRect] = useState<DrawRect | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef({ x: 0, y: 0 });

  // Measure workspace stage and maintain aspect ratio
  useEffect(() => {
    const el = stageWrapperRef.current;
    if (!el || !metadata) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const aspect = metadata.width / Math.max(1, metadata.height);
      let width = rect.width;
      let height = width / aspect;

      if (height > rect.height) {
        height = rect.height;
        width = height * aspect;
      }

      setStageSize({
        width: Math.max(160, Math.floor(width)),
        height: Math.max(90, Math.floor(height)),
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [metadata]);

  // Track fullscreen changes
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const isFallbackPlayback = Boolean(
    metadata && metadata.nativePlayable === false && file
  );

  const drawFrameFromSource = useCallback(
    (source: HTMLVideoElement | HTMLCanvasElement, frameTime: number) => {
      const canvas = canvasRef.current;
      const meta = useVideoStore.getState().metadata;
      if (!canvas || !meta) return;
      if (stageSize.width <= 0 || stageSize.height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const maxPreviewWidth = 1440;
      const rawTargetW = Math.round(stageSize.width * dpr);
      const scaleDown =
        rawTargetW > maxPreviewWidth ? maxPreviewWidth / rawTargetW : 1;
      const targetW = Math.max(2, Math.round(rawTargetW * scaleDown));
      const targetH = Math.max(
        2,
        Math.round(stageSize.height * dpr * scaleDown)
      );

      const state = useVideoStore.getState();
      const masks = state.showBefore
        ? []
        : state.people.flatMap((person) => {
            if (!person.selected) return [];
            const obs = getPersonObservationAtTime(person, frameTime);
            if (!obs) return [];
            return [buildPersonMaskItem(person, obs.box)];
          });

      renderFrameWithFaceMasks(
        canvas,
        source,
        meta.width,
        meta.height,
        masks,
        targetW,
        targetH
      );
    },
    [stageSize.height, stageSize.width]
  );

  // Draw the current video frame + active masks into the preview canvas
  const drawCurrentFrame = useCallback(() => {
    if (isFallbackPlayback) {
      const player = fallbackPlayerRef.current;
      const frameCanvas = player?.getCurrentCanvas();
      if (!player || !frameCanvas) return;
      drawFrameFromSource(frameCanvas, player.getCurrentTime());
      return;
    }

    const video = videoRef.current;
    if (!video || video.readyState < 2) return;
    drawFrameFromSource(video, video.currentTime);
  }, [drawFrameFromSource, isFallbackPlayback]);

  // Initialize Mediabunny/WebCodecs fallback player when <video> cannot decode natively
  useEffect(() => {
    if (!isFallbackPlayback || !file) {
      fallbackPlayerRef.current?.dispose();
      fallbackPlayerRef.current = null;
      return;
    }

    const player = new MediabunnyFallbackPlayer(file, {
      onFrame: (frameCanvas, timestamp) => {
        drawFrameFromSource(frameCanvas, timestamp);
      },
      onTimeUpdate: (now) => {
        lastVideoReportedTimeRef.current = now;
        setRenderTickTime(now);
        if (Math.abs(useVideoStore.getState().currentTime - now) >= 0.05) {
          setCurrentTime(now);
        }
      },
      onEnded: () => {
        setIsPlaying(false);
        const dur = useVideoStore.getState().metadata?.duration;
        if (dur) {
          lastVideoReportedTimeRef.current = dur;
          setCurrentTime(dur);
        }
      },
    });
    fallbackPlayerRef.current = player;

    const initialTime = useVideoStore.getState().currentTime;
    void player.ready().then(() => {
      if (fallbackPlayerRef.current !== player) return;
      if (initialTime > 0) {
        void player.seek(initialTime);
      } else {
        drawCurrentFrame();
      }
    });

    return () => {
      if (fallbackPlayerRef.current === player) {
        fallbackPlayerRef.current = null;
      }
      player.dispose();
    };
  }, [
    drawCurrentFrame,
    drawFrameFromSource,
    file,
    isFallbackPlayback,
    setCurrentTime,
    setIsPlaying,
  ]);

  // Re-draw whenever store state (masks/people/before-after/time) changes while paused
  useEffect(() => {
    drawCurrentFrame();
  }, [
    drawCurrentFrame,
    people,
    showBefore,
    currentTime,
    stageSize.width,
    stageSize.height,
  ]);

  // Sync store `playbackRate` & mute state to <video> or fallback player
  useEffect(() => {
    if (isFallbackPlayback) {
      const player = fallbackPlayerRef.current;
      if (!player) return;
      player.setPlaybackRate(playbackRate);
      player.setMuted(isMuted);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = playbackRate;
    video.muted = isMuted;
  }, [isFallbackPlayback, playbackRate, isMuted]);

  // Sync store `isPlaying` to <video> or fallback player
  useEffect(() => {
    if (isFallbackPlayback) {
      const player = fallbackPlayerRef.current;
      if (!player) return;
      if (isPlaying) {
        let startAt = player.getCurrentTime();
        if (
          metadata &&
          startAt >= Math.max(0, metadata.duration - 0.05)
        ) {
          startAt = 0;
          lastVideoReportedTimeRef.current = 0;
          setCurrentTime(0);
        }
        player.play(startAt);
      } else {
        player.pause();
        drawCurrentFrame();
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      if (
        metadata &&
        video.currentTime >= Math.max(0, metadata.duration - 0.05)
      ) {
        video.currentTime = 0;
        lastVideoReportedTimeRef.current = 0;
        setCurrentTime(0);
      }
      const playPromise = video.play();
      if (playPromise) {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      if (!video.paused) {
        video.pause();
      }
      drawCurrentFrame();
    }
  }, [
    drawCurrentFrame,
    isFallbackPlayback,
    isPlaying,
    metadata,
    setCurrentTime,
    setIsPlaying,
  ]);

  // Sync external seeks from store `currentTime` to <video> or fallback player
  useEffect(() => {
    if (isFallbackPlayback) {
      const player = fallbackPlayerRef.current;
      if (!player) return;
      if (
        Math.abs(currentTime - lastVideoReportedTimeRef.current) > 0.02 ||
        Math.abs(player.getCurrentTime() - currentTime) > 0.08
      ) {
        lastVideoReportedTimeRef.current = currentTime;
        setRenderTickTime(currentTime);
        void player.seek(currentTime);
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    if (
      Math.abs(currentTime - lastVideoReportedTimeRef.current) > 0.02 ||
      Math.abs(video.currentTime - currentTime) > 0.08
    ) {
      if (Math.abs(video.currentTime - currentTime) > 0.03) {
        video.currentTime = currentTime;
      }
      lastVideoReportedTimeRef.current = currentTime;
      setRenderTickTime(currentTime);
    }
  }, [currentTime, isFallbackPlayback]);

  // Frame loop during playback (uses requestVideoFrameCallback if available)
  useEffect(() => {
    if (isFallbackPlayback) return;
    const video = videoRef.current;
    if (!video || !isPlaying) return;

    let rafId = 0;
    let vfcId = 0;
    let active = true;
    const videoAny = video as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
      cancelVideoFrameCallback?: (id: number) => void;
    };

    const tick = () => {
      if (!active) return;
      drawCurrentFrame();
      const now = video.currentTime;
      lastVideoReportedTimeRef.current = now;
      setRenderTickTime(now);

      if (Math.abs(useVideoStore.getState().currentTime - now) >= 0.05) {
        setCurrentTime(now);
      }

      if (videoAny.requestVideoFrameCallback) {
        vfcId = videoAny.requestVideoFrameCallback(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (videoAny.requestVideoFrameCallback) {
      vfcId = videoAny.requestVideoFrameCallback(tick);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      active = false;
      if (vfcId && videoAny.cancelVideoFrameCallback) {
        videoAny.cancelVideoFrameCallback(vfcId);
      }
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [drawCurrentFrame, isFallbackPlayback, isPlaying, setCurrentTime]);

  // Keyboard shortcuts (Space: play/pause, Left/Right: -1s/+1s)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        setIsPlaying(!useVideoStore.getState().isPlaying);
      } else if (event.code === "ArrowLeft") {
        event.preventDefault();
        const next = Math.max(0, useVideoStore.getState().currentTime - 1);
        setCurrentTime(next);
      } else if (event.code === "ArrowRight") {
        event.preventDefault();
        const dur = useVideoStore.getState().metadata?.duration ?? 0;
        const next = Math.min(dur, useVideoStore.getState().currentTime + 1);
        setCurrentTime(next);
      } else if (event.code === "Escape" && useVideoStore.getState().manualMode !== "off") {
        setManualMode("off");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setCurrentTime, setIsPlaying, setManualMode]);

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      toast.error("Fullscreen mode is unavailable in this browser view.");
    }
  };

  const handleSeekRelative = (delta: number) => {
    if (!metadata) return;
    const base = isFallbackPlayback
      ? (fallbackPlayerRef.current?.getCurrentTime() ?? currentTime)
      : (videoRef.current?.currentTime ?? currentTime);
    const next = Math.min(metadata.duration, Math.max(0, base + delta));
    setCurrentTime(next);
  };

  // Manual face drawing handlers
  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (manualMode === "off" || !stageSize.width || !stageSize.height) return;
    event.preventDefault();
    event.stopPropagation();

    if (isPlaying) {
      setIsPlaying(false);
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(0, event.clientX - rect.left), rect.width);
    const y = Math.min(Math.max(0, event.clientY - rect.top), rect.height);
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrawRect({ startX: x, startY: y, currentX: x, currentY: y });
  };

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drawRect) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(0, event.clientX - rect.left), rect.width);
    const y = Math.min(Math.max(0, event.clientY - rect.top), rect.height);
    setDrawRect((prev) =>
      prev ? { ...prev, currentX: x, currentY: y } : null
    );
  };

  const handleStagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drawRect || !metadata) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const minX = Math.min(drawRect.startX, drawRect.currentX);
    const minY = Math.min(drawRect.startY, drawRect.currentY);
    const widthPx = Math.abs(drawRect.currentX - drawRect.startX);
    const heightPx = Math.abs(drawRect.currentY - drawRect.startY);
    setDrawRect(null);

    if (widthPx < 14 || heightPx < 14 || rect.width <= 0 || rect.height <= 0) {
      toast.info("Drag a larger rectangle around the face.");
      return;
    }

    const scaleX = metadata.width / rect.width;
    const scaleY = metadata.height / rect.height;
    const box: FaceBox = {
      x: Math.round(minX * scaleX),
      y: Math.round(minY * scaleY),
      width: Math.round(widthPx * scaleX),
      height: Math.round(heightPx * scaleY),
    };

    // Extract crop thumbnail from unmasked current video frame
    let thumbnail = "";
    const frameSource: HTMLVideoElement | HTMLCanvasElement | null =
      isFallbackPlayback
        ? (fallbackPlayerRef.current?.getCurrentCanvas() ?? null)
        : videoRef.current && videoRef.current.readyState >= 2
          ? videoRef.current
          : null;

    if (frameSource) {
      let thumbCanvas = thumbCanvasRef.current;
      if (!thumbCanvas) {
        thumbCanvas = document.createElement("canvas");
        thumbCanvasRef.current = thumbCanvas;
      }
      thumbCanvas.width = metadata.width;
      thumbCanvas.height = metadata.height;
      const ctx = thumbCanvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(frameSource, 0, 0, metadata.width, metadata.height);
        thumbnail = createCanvasFaceThumbnail(
          thumbCanvas,
          metadata.width,
          metadata.height,
          box
        );
      }
    }

    const timestamp = isFallbackPlayback
      ? (fallbackPlayerRef.current?.getCurrentTime() ?? currentTime)
      : (videoRef.current?.currentTime ?? currentTime);
    const mode = manualMode === "fix-active" ? "fix-active" : "new-person";
    addManualObservation(box, timestamp, thumbnail, mode);
    toast.success(
      mode === "fix-active"
        ? "Updated tracked face position at current timestamp."
        : "Added new manually tracked person."
    );
  };

  const displayTime = isPlaying ? renderTickTime : currentTime;

  // Active person overlays at current timestamp
  const activeOverlays = useMemo(() => {
    if (!metadata || stageSize.width <= 0 || stageSize.height <= 0) return [];
    const scaleX = stageSize.width / metadata.width;
    const scaleY = stageSize.height / metadata.height;

    return people.flatMap((person) => {
      const obs = getPersonObservationAtTime(person, displayTime);
      if (!obs) return [];
      const cfg = person.maskConfig;
      const canAdjust = person.selected && cfg.effect === "emoji";
      const adjusted =
        (cfg.emojiScale ?? 1) !== 1 || cfg.emojiOffset !== undefined;
      // Once the emoji is moved/resized, the box follows it so it can
      // always be grabbed again.
      let box = obs.box;
      if (canAdjust && adjusted) {
        const offset = getPersonEmojiOffsetPx(person, obs.box);
        box = getEmojiCoverRect(
          obs.box,
          cfg.intensity,
          cfg.emojiScale ?? 1,
          offset?.x ?? 0,
          offset?.y ?? 0
        );
      }
      return [
        {
          person,
          obs,
          canAdjust,
          adjusted,
          left: box.x * scaleX,
          top: box.y * scaleY,
          width: box.width * scaleX,
          height: box.height * scaleY,
        },
      ];
    });
  }, [displayTime, metadata, people, stageSize.height, stageSize.width]);

  // Ctrl/Cmd+scroll or pinch over an emoji resizes it.
  const pinchActiveRef = useEmojiGestures({
    listenRef: stageRef,
    coordsRef: stageRef,
    enabled: showBoxes && !showBefore && manualMode === "off",
    getTargets: () =>
      activeOverlays
        .filter((o) => o.canAdjust)
        .map((o) => ({
          id: o.person.id,
          left: o.left,
          top: o.top,
          width: o.width,
          height: o.height,
          scale: o.person.maskConfig.emojiScale ?? 1,
        })),
    setScale: (id, scale) => {
      if (useVideoStore.getState().isPlaying) setIsPlaying(false);
      setPersonEmojiScale(id, scale);
    },
    attachKey: Boolean(metadata),
  });

  const isDetecting =
    detectionStatus === "extracting" ||
    detectionStatus === "detecting" ||
    detectionStatus === "tracking";

  const statusLabel =
    detectionStatus === "extracting"
      ? "Preparing video frames"
      : detectionStatus === "detecting"
        ? "Detecting faces locally"
        : detectionStatus === "tracking"
          ? "Tracking people across frames"
          : "";

  if (!videoUrl || !metadata) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-muted/35"
    >
      {/* Top status bar: detection progress or manual drawing banner */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex flex-col items-center gap-2 px-4">
        {isDetecting ? (
          <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border border-border/80 bg-background/95 px-3.5 py-2.5 shadow-md backdrop-blur-md">
            <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>{statusLabel}</span>
                <span className="font-mono text-muted-foreground">
                  {Math.round(detectionProgress * 100)}%
                </span>
              </div>
              <Progress value={Math.round(detectionProgress * 100)} />
            </div>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={cancelDetection}
              aria-label="Cancel face detection"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        ) : null}

        {detectionStatus === "error" && detectionError ? (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-destructive/40 bg-background/95 px-3.5 py-2 text-xs shadow-md backdrop-blur-md">
            <AlertTriangle className="size-4 shrink-0 text-destructive" />
            <span className="text-foreground">{detectionError}</span>
            <Button
              variant="outline"
              size="xs"
              onClick={() => void retryDetection()}
            >
              Retry
            </Button>
          </div>
        ) : null}

        {exportStatus === "success" ? (
          <DownloadedBanner
            newLabel="Edit new video"
            onNew={clearVideoSession}
            onDismiss={dismissExportStatus}
          />
        ) : null}

        {manualMode !== "off" ? (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-primary/40 bg-background/95 px-3.5 py-1.5 text-xs font-medium shadow-md backdrop-blur-md">
            <PlusSquare className="size-3.5 text-primary" />
            <span>
              {manualMode === "fix-active"
                ? "Draw rectangle on video to adjust selected person at this frame"
                : "Draw rectangle on video to add a missed person"}
            </span>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setManualMode("off")}
            >
              Done
            </Button>
          </div>
        ) : null}
      </div>

      {/* Centered Video + Canvas Stage */}
      <div
        ref={stageWrapperRef}
        className="relative flex min-h-0 flex-1 items-center justify-center p-3 sm:p-5"
      >
        <div
          ref={stageRef}
          style={{
            width: stageSize.width || "100%",
            height: stageSize.height || "100%",
          }}
          className={cn(
            "relative overflow-hidden rounded-xl border border-border/80 bg-black shadow-lg select-none",
            manualMode !== "off" && "cursor-crosshair"
          )}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
        >
          {/* Hidden/underlying synced media element driving decoding and audio */}
          {!isFallbackPlayback ? (
            <video
              ref={videoRef}
              src={videoUrl}
              playsInline
              preload="auto"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
              onLoadedData={() => {
                if (videoRef.current) {
                  videoRef.current.currentTime =
                    useVideoStore.getState().currentTime;
                }
                drawCurrentFrame();
              }}
              onSeeked={() => {
                drawCurrentFrame();
                if (videoRef.current) {
                  setRenderTickTime(videoRef.current.currentTime);
                }
              }}
              onEnded={() => {
                setIsPlaying(false);
                if (metadata) {
                  lastVideoReportedTimeRef.current = metadata.duration;
                  setCurrentTime(metadata.duration);
                }
              }}
            />
          ) : null}

          {/* Live rendered frame (raw in Before mode, masked in After mode) */}
          <canvas
            ref={canvasRef}
            onClick={() => {
              if (manualMode === "off") {
                setIsPlaying(!isPlaying);
              }
            }}
            className="block h-full w-full"
          />

          {/* Interactive bounding box overlays */}
          {showBoxes && !showBefore && manualMode === "off" ? (
            <div className="pointer-events-none absolute inset-0">
              {activeOverlays.map(
                ({ person, obs, canAdjust, adjusted, left, top, width, height }) => (
                  <FaceOverlayBox
                    key={person.id}
                    left={left}
                    top={top}
                    width={width}
                    height={height}
                    label={person.label}
                    hidden={person.selected}
                    highlighted={person.id === activePersonId}
                    uncertain={obs.isUncertain}
                    canAdjust={canAdjust}
                    adjusted={adjusted}
                    emojiScale={person.maskConfig.emojiScale ?? 1}
                    pinchActiveRef={pinchActiveRef}
                    onFocus={() => setActivePerson(person.id)}
                    onToggleHidden={() => togglePerson(person.id)}
                    onDragStart={() => {
                      if (useVideoStore.getState().isPlaying) setIsPlaying(false);
                      dragOriginRef.current = {
                        x: person.maskConfig.emojiOffset?.x ?? 0,
                        y: person.maskConfig.emojiOffset?.y ?? 0,
                      };
                    }}
                    onDragMove={(dx, dy) => {
                      // Offset is stored relative to the box size; keep the
                      // emoji center inside the video frame.
                      const box = obs.box;
                      const scaleX = stageSize.width / metadata.width;
                      const scaleY = stageSize.height / metadata.height;
                      const cx0 = box.x + box.width / 2;
                      const cy0 = box.y + box.height / 2;
                      const origin = dragOriginRef.current;
                      const pxX = Math.min(
                        metadata.width - cx0,
                        Math.max(-cx0, origin.x * box.width + dx / scaleX)
                      );
                      const pxY = Math.min(
                        metadata.height - cy0,
                        Math.max(-cy0, origin.y * box.height + dy / scaleY)
                      );
                      setPersonEmojiOffset(
                        person.id,
                        pxX / Math.max(1, box.width),
                        pxY / Math.max(1, box.height)
                      );
                    }}
                    onEmojiScale={(scale) => setPersonEmojiScale(person.id, scale)}
                    onEmojiReset={() => resetPersonEmoji(person.id)}
                  />
                )
              )}
            </div>
          ) : null}

          {/* Manual draw box preview */}
          {drawRect ? (
            <div
              style={{
                left: Math.min(drawRect.startX, drawRect.currentX),
                top: Math.min(drawRect.startY, drawRect.currentY),
                width: Math.abs(drawRect.currentX - drawRect.startX),
                height: Math.abs(drawRect.currentY - drawRect.startY),
              }}
              className="pointer-events-none absolute rounded-md border-2 border-dashed border-primary bg-primary/15"
            />
          ) : null}

          {/* Before / After pill */}
          {showBefore ? (
            <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
              Original video
            </span>
          ) : null}
        </div>
      </div>

      {/* Bottom Transport Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-background/95 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? "Pause video" : "Play video"}
          >
            {isPlaying ? (
              <Pause className="size-4" />
            ) : (
              <Play className="size-4" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => handleSeekRelative(-5)}
            aria-label="Back 5 seconds"
            title="Back 5s"
          >
            <RotateCcw className="size-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => handleSeekRelative(5)}
            aria-label="Forward 5 seconds"
            title="Forward 5s"
          >
            <RotateCw className="size-3.5" />
          </Button>

          <div className="ml-1 flex items-baseline gap-1 font-mono text-xs tabular-nums">
            <span className="font-medium text-foreground">
              {formatTimestampPrecise(displayTime)}
            </span>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground">
              {formatTimestampPrecise(metadata.duration)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? "Unmute audio" : "Mute audio"}
          >
            {isMuted ? (
              <VolumeX className="size-3.5 text-muted-foreground" />
            ) : (
              <Volume2 className="size-3.5" />
            )}
          </Button>

          <div className="flex items-center rounded-lg border border-border/80 bg-muted/40 p-0.5">
            {PLAYBACK_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setPlaybackRate(rate)}
                className={cn(
                  "rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium transition-colors",
                  playbackRate === rate
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {rate}x
              </button>
            ))}
          </div>

          <Button
            variant={showBefore ? "secondary" : "outline"}
            size="xs"
            onClick={toggleBeforeAfter}
          >
            {showBefore ? (
              <EyeOff className="size-3.5" />
            ) : (
              <Eye className="size-3.5" />
            )}
            <span>{showBefore ? "Original" : "Compare"}</span>
          </Button>

          <Button
            variant={showBoxes ? "secondary" : "outline"}
            size="xs"
            onClick={toggleBoxes}
            className="hidden sm:inline-flex"
          >
            <ScanFace className="size-3.5" />
            <span>Boxes</span>
          </Button>

          <Button
            variant={manualMode === "new-person" ? "default" : "outline"}
            size="xs"
            onClick={() =>
              setManualMode(manualMode === "new-person" ? "off" : "new-person")
            }
            className="hidden sm:inline-flex"
          >
            <PlusSquare className="size-3.5" />
            <span>Add face</span>
          </Button>

          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => void handleToggleFullscreen()}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="size-3.5" />
            ) : (
              <Maximize2 className="size-3.5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
