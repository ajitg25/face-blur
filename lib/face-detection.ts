import type { FaceDetector as MediaPipeFaceDetector } from "@mediapipe/tasks-vision";
import { createFaceThumbnail } from "@/lib/image-utils";
import type { DetectedFace, FaceBox } from "@/types/face";

/**
 * Local static paths for MediaPipe Tasks Vision runtime and model assets.
 * Both are bundled in `public/` so zero external network requests are made.
 */
export const MEDIAPIPE_WASM_PATH = "/mediapipe/wasm";
export const MEDIAPIPE_FACE_MODEL_PATH = "/models/blaze_face_short_range.tflite";

const MAX_TILE_INPUT_PX = 512;
const MIN_DETECTION_CONFIDENCE = 0.38;
const MIN_SUPPRESSION_THRESHOLD = 0.3;

let detectorPromise: Promise<MediaPipeFaceDetector> | null = null;
let detectorInstance: MediaPipeFaceDetector | null = null;

/**
 * Lazily initialize and cache the MediaPipe FaceDetector singleton in the browser.
 * Reuses the initialized WASM runtime and model across multiple uploaded images.
 */
export async function getFaceDetector(): Promise<MediaPipeFaceDetector> {
  if (typeof window === "undefined") {
    throw new Error("Face detection can only run in a browser environment.");
  }

  if (detectorInstance) {
    return detectorInstance;
  }

  if (!detectorPromise) {
    detectorPromise = (async () => {
      // MediaPipe's TFLite XNNPACK log emits "INFO: ..." through Emscripten stderr (console.error).
      // Downgrade those INFO messages to console.info during init so dev overlays don't flag false errors.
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
            runningMode: "IMAGE",
            minDetectionConfidence: MIN_DETECTION_CONFIDENCE,
            minSuppressionThreshold: MIN_SUPPRESSION_THRESHOLD,
          }
        );

        detectorInstance = detector;
        return detector;
      } catch (err) {
        detectorPromise = null;
        throw err;
      } finally {
        console.error = originalConsoleError;
      }
    })();
  }

  return detectorPromise;
}

/** Close the cached MediaPipe FaceDetector and release WASM resources. */
export function disposeFaceDetector(): void {
  if (detectorInstance) {
    try {
      detectorInstance.close();
    } catch {
      // Ignore cleanup errors if already closed.
    }
    detectorInstance = null;
  }
  detectorPromise = null;
}

function clampBoxToImage(box: FaceBox, imgW: number, imgH: number): FaceBox | null {
  const x = Math.max(0, Math.round(box.x));
  const y = Math.max(0, Math.round(box.y));
  const right = Math.min(imgW, Math.round(box.x + box.width));
  const bottom = Math.min(imgH, Math.round(box.y + box.height));
  const width = right - x;
  const height = bottom - y;

  if (width < 12 || height < 12) return null;

  const aspect = width / height;
  if (aspect < 0.5 || aspect > 1.85) return null;

  return { x, y, width, height };
}

interface CandidateBox {
  box: FaceBox;
  confidence: number;
}

function boxArea(box: FaceBox): number {
  return box.width * box.height;
}

function intersectionArea(a: FaceBox, b: FaceBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  if (x2 <= x1 || y2 <= y1) return 0;
  return (x2 - x1) * (y2 - y1);
}

/** Deduplicate overlapping detections from multi-scale tiles via IoU and containment checks. */
function deduplicateCandidates(candidates: CandidateBox[]): CandidateBox[] {
  const sorted = [...candidates].sort((a, b) => b.confidence - a.confidence);
  const kept: CandidateBox[] = [];

  for (const candidate of sorted) {
    const areaA = boxArea(candidate.box);
    let overlapsExisting = false;

    for (const existing of kept) {
      const inter = intersectionArea(candidate.box, existing.box);
      if (inter <= 0) continue;

      const areaB = boxArea(existing.box);
      const union = areaA + areaB - inter;
      const iou = union > 0 ? inter / union : 0;
      const containment = inter / Math.min(areaA, areaB);

      if (iou > 0.32 || containment > 0.52) {
        overlapsExisting = true;
        break;
      }
    }

    if (!overlapsExisting) {
      kept.push(candidate);
    }
  }

  return kept;
}

interface TileSpec {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function buildOverlappingGridTiles(
  imgW: number,
  imgH: number,
  gridSize: number,
  overlapRatio = 0.28
): TileSpec[] {
  const tiles: TileSpec[] = [];
  const stepX = imgW / (gridSize - overlapRatio * (gridSize - 1));
  const stepY = imgH / (gridSize - overlapRatio * (gridSize - 1));
  const tileW = Math.min(imgW, Math.round(stepX));
  const tileH = Math.min(imgH, Math.round(stepY));
  const strideX = gridSize > 1 ? (imgW - tileW) / (gridSize - 1) : 0;
  const strideY = gridSize > 1 ? (imgH - tileH) / (gridSize - 1) : 0;

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const sx = Math.max(0, Math.min(imgW - tileW, Math.round(col * strideX)));
      const sy = Math.max(0, Math.min(imgH - tileH, Math.round(row * strideY)));
      tiles.push({ sx, sy, sw: tileW, sh: tileH });
    }
  }

  return tiles;
}

/**
 * Run multi-scale on-device face detection across the full image and overlapping tiles
 * so both large foreground faces and smaller background faces in group photos are detected.
 */
export async function detectFacesInImage(
  image: HTMLImageElement,
  onStageChange?: (stage: "loading" | "detecting") => void
): Promise<DetectedFace[]> {
  onStageChange?.("loading");
  const detector = await getFaceDetector();

  onStageChange?.("detecting");

  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  const maxSide = Math.max(naturalWidth, naturalHeight);

  // Build tile passes: full image + 2x2 + 3x3 (+ 4x4 for large high-res photos).
  const tiles: TileSpec[] = [
    { sx: 0, sy: 0, sw: naturalWidth, sh: naturalHeight },
    ...buildOverlappingGridTiles(naturalWidth, naturalHeight, 2, 0.28),
  ];

  if (maxSide >= 700) {
    tiles.push(...buildOverlappingGridTiles(naturalWidth, naturalHeight, 3, 0.3));
  }
  if (maxSide >= 1400) {
    tiles.push(...buildOverlappingGridTiles(naturalWidth, naturalHeight, 4, 0.3));
  }

  const tileCanvas = document.createElement("canvas");
  const tileCtx = tileCanvas.getContext("2d");
  const candidates: CandidateBox[] = [];

  if (tileCtx) {
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      const tileMax = Math.max(tile.sw, tile.sh);
      const scale = tileMax > MAX_TILE_INPUT_PX ? MAX_TILE_INPUT_PX / tileMax : 1;
      const canvasW = Math.max(1, Math.round(tile.sw * scale));
      const canvasH = Math.max(1, Math.round(tile.sh * scale));

      if (tileCanvas.width !== canvasW) tileCanvas.width = canvasW;
      if (tileCanvas.height !== canvasH) tileCanvas.height = canvasH;

      tileCtx.clearRect(0, 0, canvasW, canvasH);
      tileCtx.drawImage(
        image,
        tile.sx,
        tile.sy,
        tile.sw,
        tile.sh,
        0,
        0,
        canvasW,
        canvasH
      );

      const invScale = 1 / scale;
      const result = detector.detect(tileCanvas);

      for (const detection of result.detections) {
        if (!detection.boundingBox) continue;

        const mappedBox: FaceBox = {
          x: tile.sx + detection.boundingBox.originX * invScale,
          y: tile.sy + detection.boundingBox.originY * invScale,
          width: detection.boundingBox.width * invScale,
          height: detection.boundingBox.height * invScale,
        };

        const clamped = clampBoxToImage(mappedBox, naturalWidth, naturalHeight);
        if (!clamped) continue;

        const confidence = detection.categories?.[0]?.score ?? 0;
        candidates.push({ box: clamped, confidence });
      }
    }
  } else {
    const result = detector.detect(image);
    for (const detection of result.detections) {
      if (!detection.boundingBox) continue;
      const clamped = clampBoxToImage(
        {
          x: detection.boundingBox.originX,
          y: detection.boundingBox.originY,
          width: detection.boundingBox.width,
          height: detection.boundingBox.height,
        },
        naturalWidth,
        naturalHeight
      );
      if (!clamped) continue;
      candidates.push({
        box: clamped,
        confidence: detection.categories?.[0]?.score ?? 0,
      });
    }
  }

  const deduped = deduplicateCandidates(candidates);

  // Sort faces naturally top-to-bottom (row bands), then left-to-right.
  deduped.sort((a, b) => {
    const rowThreshold = Math.min(a.box.height, b.box.height) * 0.55;
    if (Math.abs(a.box.y - b.box.y) > rowThreshold) {
      return a.box.y - b.box.y;
    }
    return a.box.x - b.box.x;
  });

  return deduped.map((item, index) => ({
    id: `face-${index + 1}`,
    box: item.box,
    confidence: Math.round(item.confidence * 100) / 100,
    thumbnail: createFaceThumbnail(image, item.box),
  }));
}
