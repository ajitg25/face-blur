import type { FaceDetector as MediaPipeFaceDetector } from "@mediapipe/tasks-vision";
import { ALL_FORMATS, BlobSource, CanvasSink, Input } from "mediabunny";

import {
  MEDIAPIPE_FACE_MODEL_PATH,
  MEDIAPIPE_WASM_PATH,
} from "@/lib/face-detection";
import { createCanvasFaceThumbnail } from "@/lib/video-utils";
import type { FaceBox } from "@/types/face";

const MAX_VIDEO_INPUT_PX = 720;
const MIN_VIDEO_DETECTION_CONFIDENCE = 0.42;
const MIN_VIDEO_SUPPRESSION_THRESHOLD = 0.3;

let videoDetectorPromise: Promise<MediaPipeFaceDetector> | null = null;
let videoDetectorInstance: MediaPipeFaceDetector | null = null;

/**
 * Lazily initialize and cache the MediaPipe FaceDetector configured in `"VIDEO"`
 * running mode for temporal frame detection via `detectForVideo()`.
 */
export async function getVideoFaceDetector(): Promise<MediaPipeFaceDetector> {
  if (typeof window === "undefined") {
    throw new Error("Video face detection can only run in a browser.");
  }

  if (videoDetectorInstance) {
    return videoDetectorInstance;
  }

  if (!videoDetectorPromise) {
    videoDetectorPromise = (async () => {
      const originalConsoleError = console.error;
      console.error = (...args: unknown[]) => {
        if (typeof args[0] === "string" && args[0].startsWith("INFO:")) {
          console.info(...args);
          return;
        }
        originalConsoleError(...args);
      };

      try {
        const vision = await import("@mediapipe/tasks-vision");
        const filesetResolver = await vision.FilesetResolver.forVisionTasks(
          MEDIAPIPE_WASM_PATH
        );

        const detector = await vision.FaceDetector.createFromOptions(
          filesetResolver,
          {
            baseOptions: {
              modelAssetPath: MEDIAPIPE_FACE_MODEL_PATH,
              delegate: "CPU",
            },
            runningMode: "VIDEO",
            minDetectionConfidence: MIN_VIDEO_DETECTION_CONFIDENCE,
            minSuppressionThreshold: MIN_VIDEO_SUPPRESSION_THRESHOLD,
          }
        );

        videoDetectorInstance = detector;
        return detector;
      } catch (err) {
        videoDetectorPromise = null;
        throw err;
      } finally {
        console.error = originalConsoleError;
      }
    })();
  }

  return videoDetectorPromise;
}

/** Release the cached VIDEO-mode MediaPipe FaceDetector and WASM resources. */
export function disposeVideoFaceDetector(): void {
  if (videoDetectorInstance) {
    try {
      videoDetectorInstance.close();
    } catch {
      // Ignore cleanup errors.
    }
    videoDetectorInstance = null;
  }
  videoDetectorPromise = null;
}

export interface FrameFaceDetection {
  box: FaceBox;
  confidence: number;
  thumbnail: string;
  /** Compact normalized 8x8 RGB appearance signature for re-identification across occlusions/crossings. */
  appearance: Float32Array;
}

export interface SampledFrameDetections {
  timestamp: number;
  detections: FrameFaceDetection[];
}

function clampVideoBox(
  box: FaceBox,
  width: number,
  height: number
): FaceBox | null {
  const x = Math.max(0, Math.round(box.x));
  const y = Math.max(0, Math.round(box.y));
  const right = Math.min(width, Math.round(box.x + box.width));
  const bottom = Math.min(height, Math.round(box.y + box.height));
  const w = right - x;
  const h = bottom - y;

  if (w < 14 || h < 14) return null;
  const aspect = w / h;
  if (aspect < 0.5 || aspect > 1.85) return null;
  return { x, y, width: w, height: h };
}

function intersectionArea(a: FaceBox, b: FaceBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  if (x2 <= x1 || y2 <= y1) return 0;
  return (x2 - x1) * (y2 - y1);
}

function deduplicateFrameCandidates(
  candidates: Array<{ box: FaceBox; confidence: number }>
): Array<{ box: FaceBox; confidence: number }> {
  const sorted = [...candidates].sort((a, b) => b.confidence - a.confidence);
  const kept: Array<{ box: FaceBox; confidence: number }> = [];

  for (const cand of sorted) {
    const areaA = cand.box.width * cand.box.height;
    let duplicate = false;

    for (const existing of kept) {
      const inter = intersectionArea(cand.box, existing.box);
      if (inter <= 0) continue;
      const areaB = existing.box.width * existing.box.height;
      const iou = inter / (areaA + areaB - inter);
      const containment = inter / Math.min(areaA, areaB);

      if (iou > 0.32 || containment > 0.52) {
        duplicate = true;
        break;
      }
    }

    if (!duplicate) {
      kept.push(cand);
    }
  }

  return kept;
}

/** Extract a normalized 8x8 RGB appearance vector from a face box on the frame canvas. */
function extractAppearanceSignature(
  frameCanvas: HTMLCanvasElement | OffscreenCanvas,
  box: FaceBox,
  sigCanvas: HTMLCanvasElement,
  sigCtx: CanvasRenderingContext2D
): Float32Array {
  sigCtx.clearRect(0, 0, 8, 8);
  sigCtx.drawImage(
    frameCanvas,
    box.x,
    box.y,
    box.width,
    box.height,
    0,
    0,
    8,
    8
  );
  const { data } = sigCtx.getImageData(0, 0, 8, 8);
  const vec = new Float32Array(8 * 8 * 3);
  let normSq = 0;

  for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    vec[j] = r;
    vec[j + 1] = g;
    vec[j + 2] = b;
    normSq += r * r + g * g + b * b;
  }

  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < vec.length; i++) {
    vec[i] /= norm;
  }
  return vec;
}

function buildSampleTimestamps(duration: number): number[] {
  // Sample at 4 FPS for clips <= 45s and 3 FPS for longer clips (up to 2 min).
  const fps = duration <= 45 ? 4 : 3;
  const step = 1 / fps;
  const timestamps: number[] = [];

  for (let t = 0; t < duration - 0.04; t += step) {
    timestamps.push(Math.round(t * 1000) / 1000);
  }

  if (
    timestamps.length === 0 ||
    duration - timestamps[timestamps.length - 1] > 0.15
  ) {
    timestamps.push(Math.max(0, Math.round((duration - 0.05) * 1000) / 1000));
  }

  return timestamps;
}

interface TileRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function getDetectionTiles(width: number, height: number): TileRect[] {
  // MediaPipe VIDEO mode relies on sequential temporal state across whole frames;
  // splitting frames into separate cropped tiles corrupts temporal tracking and
  // amplifies false positives on clothing/microphones.
  return [{ sx: 0, sy: 0, sw: width, sh: height }];
}

function detectFacesOnFrameCanvas(
  detector: MediaPipeFaceDetector,
  frameCanvas: HTMLCanvasElement | OffscreenCanvas,
  frameWidth: number,
  frameHeight: number,
  timestampMs: number,
  workCanvas: HTMLCanvasElement,
  workCtx: CanvasRenderingContext2D,
  sigCanvas: HTMLCanvasElement,
  sigCtx: CanvasRenderingContext2D,
  lastTimestampRef: { value: number }
): FrameFaceDetection[] {
  const tiles = getDetectionTiles(frameWidth, frameHeight);
  const rawCandidates: Array<{ box: FaceBox; confidence: number }> = [];

  for (const tile of tiles) {
    const tileMax = Math.max(tile.sw, tile.sh);
    const scale =
      tileMax > MAX_VIDEO_INPUT_PX ? MAX_VIDEO_INPUT_PX / tileMax : 1;
    const cw = Math.max(1, Math.round(tile.sw * scale));
    const ch = Math.max(1, Math.round(tile.sh * scale));

    if (workCanvas.width !== cw) workCanvas.width = cw;
    if (workCanvas.height !== ch) workCanvas.height = ch;

    workCtx.clearRect(0, 0, cw, ch);
    workCtx.drawImage(
      frameCanvas,
      tile.sx,
      tile.sy,
      tile.sw,
      tile.sh,
      0,
      0,
      cw,
      ch
    );

    // MediaPipe VIDEO mode requires strictly monotonically increasing integer timestamps.
    const nextTs = Math.max(lastTimestampRef.value + 1, timestampMs);
    lastTimestampRef.value = nextTs;

    const result = detector.detectForVideo(workCanvas, nextTs);
    const invScale = 1 / scale;

    for (const det of result.detections) {
      if (!det.boundingBox) continue;
      const mapped: FaceBox = {
        x: tile.sx + det.boundingBox.originX * invScale,
        y: tile.sy + det.boundingBox.originY * invScale,
        width: det.boundingBox.width * invScale,
        height: det.boundingBox.height * invScale,
      };
      const clamped = clampVideoBox(mapped, frameWidth, frameHeight);
      if (!clamped) continue;

      rawCandidates.push({
        box: clamped,
        confidence: det.categories?.[0]?.score ?? 0,
      });
    }
  }

  const deduped = deduplicateFrameCandidates(rawCandidates);

  return deduped.map((item) => ({
    box: item.box,
    confidence: Math.round(item.confidence * 100) / 100,
    thumbnail: createCanvasFaceThumbnail(
      frameCanvas,
      frameWidth,
      frameHeight,
      item.box
    ),
    appearance: extractAppearanceSignature(
      frameCanvas,
      item.box,
      sigCanvas,
      sigCtx
    ),
  }));
}

/**
 * Fallback frame extraction using a hidden `<video>` element when WebCodecs CanvasSink
 * cannot decode a particular browser-supported container/codec.
 */
async function* iterateVideoElementFrames(
  videoUrl: string,
  timestamps: number[],
  width: number,
  height: number,
  signal?: AbortSignal
): AsyncGenerator<{ canvas: HTMLCanvasElement; timestamp: number }> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = videoUrl;

  await new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      video.onloadeddata = null;
      video.onerror = null;
      signal?.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      cleanup();
      reject(new DOMException("Detection canceled", "AbortError"));
    };
    video.onloadeddata = () => {
      cleanup();
      resolve();
    };
    video.onerror = () => {
      cleanup();
      reject(new Error("Could not decode video frames for face detection."));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    if (video.readyState >= 2) {
      cleanup();
      resolve();
    }
  });

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  try {
    for (const ts of timestamps) {
      if (signal?.aborted) break;

      if (Math.abs(video.currentTime - ts) >= 0.001) {
        await new Promise<void>((resolve, reject) => {
          const cleanup = () => {
            video.removeEventListener("seeked", onSeeked);
            video.removeEventListener("error", onError);
            signal?.removeEventListener("abort", onAbort);
          };
          const onSeeked = () => {
            cleanup();
            resolve();
          };
          const onError = () => {
            cleanup();
            reject(
              new Error("Could not decode video frames for face detection.")
            );
          };
          const onAbort = () => {
            cleanup();
            resolve();
          };
          video.addEventListener("seeked", onSeeked, { once: true });
          video.addEventListener("error", onError, { once: true });
          signal?.addEventListener("abort", onAbort, { once: true });
          video.currentTime = ts;
        });
      }

      if (signal?.aborted) break;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(video, 0, 0, width, height);
      yield { canvas, timestamp: ts };
    }
  } finally {
    video.src = "";
  }
}

export interface VideoDetectionOptions {
  file: File;
  videoUrl: string;
  duration: number;
  width: number;
  height: number;
  signal?: AbortSignal;
  onProgress?: (progress: number, sampledCount: number, totalCount: number) => void;
}

/**
 * Sample frames across the video at 3–5 FPS and run MediaPipe FaceDetector (`VIDEO` mode)
 * with actual timestamps without blocking the main UI thread.
 */
export async function detectFacesInVideo(
  options: VideoDetectionOptions
): Promise<SampledFrameDetections[]> {
  const { file, videoUrl, duration, width, height, signal, onProgress } = options;
  const detector = await getVideoFaceDetector();

  if (signal?.aborted) {
    throw new DOMException("Detection canceled", "AbortError");
  }

  const timestamps = buildSampleTimestamps(duration);
  const totalCount = timestamps.length;

  const workCanvas = document.createElement("canvas");
  const workCtx = workCanvas.getContext("2d");
  const sigCanvas = document.createElement("canvas");
  sigCanvas.width = 8;
  sigCanvas.height = 8;
  const sigCtx = sigCanvas.getContext("2d");

  if (!workCtx || !sigCtx) {
    throw new Error("Could not initialize 2D canvas context for detection.");
  }

  const results: SampledFrameDetections[] = [];
  const lastTimestampRef = { value: 0 };

  let usedMediabunny = false;
  let input: Input | null = null;

  try {
    input = new Input({
      source: new BlobSource(file),
      formats: ALL_FORMATS,
    });
    const videoTrack = await input.getPrimaryVideoTrack();
    if (videoTrack && (await videoTrack.canDecode())) {
      usedMediabunny = true;
      const sink = new CanvasSink(videoTrack, { poolSize: 2 });
      let index = 0;

      for await (const wrapped of sink.canvasesAtTimestamps(timestamps)) {
        if (signal?.aborted) {
          throw new DOMException("Detection canceled", "AbortError");
        }

        const ts = timestamps[index] ?? wrapped?.timestamp ?? 0;
        if (wrapped) {
          const tsMs = Math.round(ts * 1000);
          const detections = detectFacesOnFrameCanvas(
            detector,
            wrapped.canvas,
            wrapped.canvas.width || width,
            wrapped.canvas.height || height,
            tsMs,
            workCanvas,
            workCtx,
            sigCanvas,
            sigCtx,
            lastTimestampRef
          );
          results.push({ timestamp: ts, detections });
        } else {
          results.push({ timestamp: ts, detections: [] });
        }

        index++;
        onProgress?.(index / totalCount, index, totalCount);

        // Yield periodically so UI progress and video controls stay responsive.
        if (index % 2 === 0) {
          await new Promise<void>((r) => requestAnimationFrame(() => r()));
        }
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    if (usedMediabunny && results.length > 0) {
      throw err;
    }
    usedMediabunny = false;
  } finally {
    input?.dispose();
  }

  if (!usedMediabunny) {
    let index = 0;
    for await (const frame of iterateVideoElementFrames(
      videoUrl,
      timestamps,
      width,
      height,
      signal
    )) {
      if (signal?.aborted) {
        throw new DOMException("Detection canceled", "AbortError");
      }

      const tsMs = Math.round(frame.timestamp * 1000);
      const detections = detectFacesOnFrameCanvas(
        detector,
        frame.canvas,
        width,
        height,
        tsMs,
        workCanvas,
        workCtx,
        sigCanvas,
        sigCtx,
        lastTimestampRef
      );
      results.push({ timestamp: frame.timestamp, detections });

      index++;
      onProgress?.(index / totalCount, index, totalCount);
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
    }
  }

  return results;
}
