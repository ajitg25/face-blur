import type { BlurEffect, MaskStyle } from "@/types/editor";
import type { FaceBox, FaceRegion } from "@/types/face";

export interface ProcessImageOptions {
  /** Faces selected for redaction. Unselected faces remain untouched. */
  faces: FaceRegion[];
  /** Effect applied to each selected face. */
  effect: BlurEffect;
  /** Intensity / scale from 5 to 100. */
  intensity: number;
  /** Fill color used when `effect === "solid"`. */
  solidColor?: string;
  /** Face emoji used when `effect === "emoji"`. */
  emoji?: string;
}

/** Per-face masking configuration used when rendering mixed effects (e.g., per-person video masks). */
export interface FaceMaskItem {
  box: FaceBox;
  effect: BlurEffect;
  intensity: number;
  solidColor?: string;
  emoji?: string;
  /** Per-face emoji size multiplier (1 = default). */
  emojiScale?: number;
  /** Per-face emoji offset from the face center, in source pixels. */
  emojiOffset?: { x: number; y: number };
}

const PAD_X_RATIO = 0.24;
const PAD_Y_RATIO = 0.28;

interface PaddedRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

function computePaddedRegion(
  box: FaceBox,
  canvasWidth: number,
  canvasHeight: number
): PaddedRegion {
  const padX = box.width * PAD_X_RATIO;
  const padY = box.height * PAD_Y_RATIO;

  const x = Math.max(0, Math.floor(box.x - padX));
  const y = Math.max(0, Math.floor(box.y - padY));
  const right = Math.min(canvasWidth, Math.ceil(box.x + box.width + padX));
  const bottom = Math.min(canvasHeight, Math.ceil(box.y + box.height + padY));

  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

let filterSupportedCache: boolean | null = null;
function supportsCanvasFilter(): boolean {
  if (filterSupportedCache !== null) return filterSupportedCache;
  if (typeof document === "undefined") return false;
  const testCanvas = document.createElement("canvas");
  const testCtx = testCanvas.getContext("2d");
  if (!testCtx) return false;
  filterSupportedCache = typeof testCtx.filter === "string";
  return filterSupportedCache;
}

const scratchCanvasPool = new Map<string, HTMLCanvasElement>();

/** Reuse temporary canvases across frames to avoid GC spikes during video playback/export. */
function getScratchCanvas(
  key: string,
  width: number,
  height: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  let canvas = scratchCanvasPool.get(key);
  if (!canvas) {
    canvas = document.createElement("canvas");
    scratchCanvasPool.set(key, canvas);
  }
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.clearRect(0, 0, w, h);
  return { canvas, ctx };
}

function applyBlurToRegion(
  targetCtx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  region: PaddedRegion,
  scale: number,
  intensity: number
): void {
  const minFaceDim = Math.min(region.width, region.height);
  const strength = Math.max(0.05, intensity / 100);
  const blurRadiusPx = Math.max(
    3,
    Math.round(minFaceDim * (0.06 + strength * 0.22))
  );
  const extraMargin = Math.ceil(blurRadiusPx * 2);

  const srcRegionX = region.x / scale;
  const srcRegionY = region.y / scale;
  const srcRegionW = region.width / scale;
  const srcRegionH = region.height / scale;
  const srcMargin = extraMargin / scale;

  const sx = Math.max(0, srcRegionX - srcMargin);
  const sy = Math.max(0, srcRegionY - srcMargin);
  const sRight = Math.min(srcWidth, srcRegionX + srcRegionW + srcMargin);
  const sBottom = Math.min(srcHeight, srcRegionY + srcRegionH + srcMargin);
  const sw = Math.max(1, sRight - sx);
  const sh = Math.max(1, sBottom - sy);

  const workW = Math.max(1, Math.round(sw * scale));
  const workH = Math.max(1, Math.round(sh * scale));

  const work = getScratchCanvas("blur-work", workW, workH);
  if (!work) return;

  if (supportsCanvasFilter()) {
    work.ctx.filter = `blur(${blurRadiusPx}px)`;
    work.ctx.drawImage(source, sx, sy, sw, sh, 0, 0, workW, workH);
    work.ctx.filter = "none";
  } else {
    const factor = Math.max(4, Math.round(4 + strength * 22));
    const smallW = Math.max(2, Math.round(workW / factor));
    const smallH = Math.max(2, Math.round(workH / factor));
    const small = getScratchCanvas("blur-small", smallW, smallH);
    if (small) {
      small.ctx.imageSmoothingEnabled = true;
      small.ctx.imageSmoothingQuality = "high";
      small.ctx.drawImage(source, sx, sy, sw, sh, 0, 0, smallW, smallH);
      work.ctx.imageSmoothingEnabled = true;
      work.ctx.imageSmoothingQuality = "high";
      work.ctx.drawImage(small.canvas, 0, 0, smallW, smallH, 0, 0, workW, workH);
    }
  }

  const mask = getScratchCanvas("blur-mask", region.width, region.height);
  if (!mask) return;

  const offsetX = Math.round((srcRegionX - sx) * scale);
  const offsetY = Math.round((srcRegionY - sy) * scale);

  mask.ctx.drawImage(
    work.canvas,
    offsetX,
    offsetY,
    region.width,
    region.height,
    0,
    0,
    region.width,
    region.height
  );

  mask.ctx.globalCompositeOperation = "destination-in";
  const cx = region.width / 2;
  const cy = region.height / 2;
  const maxR = Math.max(cx, cy);

  mask.ctx.save();
  mask.ctx.translate(cx, cy);
  mask.ctx.scale(cx / maxR, cy / maxR);
  const gradient = mask.ctx.createRadialGradient(
    0,
    0,
    maxR * 0.62,
    0,
    0,
    maxR
  );
  gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
  gradient.addColorStop(0.82, "rgba(0, 0, 0, 0.92)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  mask.ctx.fillStyle = gradient;
  mask.ctx.beginPath();
  mask.ctx.arc(0, 0, maxR, 0, Math.PI * 2);
  mask.ctx.fill();
  mask.ctx.restore();

  targetCtx.drawImage(mask.canvas, region.x, region.y);
}

function applyPixelateToRegion(
  targetCtx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  region: PaddedRegion,
  scale: number,
  intensity: number
): void {
  const minFaceDim = Math.min(region.width, region.height);
  const strength = Math.max(0.05, intensity / 100);

  const blocksAcross = Math.max(4, Math.round(22 - strength * 17));
  const blockSize = Math.max(2, minFaceDim / blocksAcross);

  const downW = Math.max(2, Math.round(region.width / blockSize));
  const downH = Math.max(2, Math.round(region.height / blockSize));

  const tiny = getScratchCanvas("pixelate-tiny", downW, downH);
  if (!tiny) return;

  const sx = region.x / scale;
  const sy = region.y / scale;
  const sw = region.width / scale;
  const sh = region.height / scale;

  tiny.ctx.imageSmoothingEnabled = true;
  tiny.ctx.imageSmoothingQuality = "medium";
  tiny.ctx.drawImage(source, sx, sy, sw, sh, 0, 0, downW, downH);

  targetCtx.save();
  const radius = Math.min(region.width, region.height) * 0.16;
  drawRoundedRectPath(
    targetCtx,
    region.x,
    region.y,
    region.width,
    region.height,
    radius
  );
  targetCtx.clip();

  targetCtx.imageSmoothingEnabled = false;
  targetCtx.drawImage(
    tiny.canvas,
    0,
    0,
    downW,
    downH,
    region.x,
    region.y,
    region.width,
    region.height
  );
  targetCtx.restore();
}

function applySolidCoverToRegion(
  targetCtx: CanvasRenderingContext2D,
  region: PaddedRegion,
  solidColor: string
): void {
  targetCtx.save();
  const radius = Math.min(region.width, region.height) * 0.18;
  drawRoundedRectPath(
    targetCtx,
    region.x,
    region.y,
    region.width,
    region.height,
    radius
  );
  targetCtx.fillStyle = solidColor;
  targetCtx.fill();
  targetCtx.restore();
}

const EMOJI_SPRITE_SIZE = 256;
const emojiSpriteCache = new Map<string, HTMLCanvasElement>();

/**
 * Render an emoji into a tightly cropped, pixel-centered offscreen sprite so
 * OS-specific font padding never shifts or shrinks the face coverage.
 */
function getEmojiSprite(emoji: string): HTMLCanvasElement | null {
  const cached = emojiSpriteCache.get(emoji);
  if (cached) return cached;
  if (typeof document === "undefined") return null;

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = EMOJI_SPRITE_SIZE;
  tempCanvas.height = EMOJI_SPRITE_SIZE;
  const tempCtx = tempCanvas.getContext("2d");
  if (!tempCtx) return null;

  const fontSize = Math.round(EMOJI_SPRITE_SIZE * 0.72);
  tempCtx.textAlign = "center";
  tempCtx.textBaseline = "middle";
  tempCtx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  tempCtx.fillText(emoji, EMOJI_SPRITE_SIZE / 2, EMOJI_SPRITE_SIZE / 2);

  const imageData = tempCtx.getImageData(
    0,
    0,
    EMOJI_SPRITE_SIZE,
    EMOJI_SPRITE_SIZE
  );
  const { data } = imageData;

  let minX = EMOJI_SPRITE_SIZE;
  let minY = EMOJI_SPRITE_SIZE;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < EMOJI_SPRITE_SIZE; y++) {
    for (let x = 0; x < EMOJI_SPRITE_SIZE; x++) {
      const alpha = data[(y * EMOJI_SPRITE_SIZE + x) * 4 + 3];
      if (alpha > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return tempCanvas;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const side = Math.max(cropW, cropH);

  const spriteCanvas = document.createElement("canvas");
  spriteCanvas.width = side;
  spriteCanvas.height = side;
  const spriteCtx = spriteCanvas.getContext("2d");
  if (!spriteCtx) return tempCanvas;

  const dx = Math.round((side - cropW) / 2);
  const dy = Math.round((side - cropH) / 2);
  spriteCtx.drawImage(
    tempCanvas,
    minX,
    minY,
    cropW,
    cropH,
    dx,
    dy,
    cropW,
    cropH
  );

  emojiSpriteCache.set(emoji, spriteCanvas);
  return spriteCanvas;
}

/** The style a face actually uses: all-faces style plus its own overrides. */
export function resolveFaceStyle<T extends Partial<MaskStyle>>(
  base: T & Pick<MaskStyle, "effect" | "intensity">,
  override?: Partial<MaskStyle>
): Pick<MaskStyle, "effect" | "intensity"> & Pick<T, "solidColor" | "emoji"> {
  return {
    effect: override?.effect ?? base.effect,
    intensity: override?.intensity ?? base.intensity,
    solidColor: override?.solidColor ?? base.solidColor,
    emoji: override?.emoji ?? base.emoji,
  };
}

/** Limits for the per-face emoji size multiplier (shared by image + video). */
export const MIN_EMOJI_SCALE = 0.4;
export const MAX_EMOJI_SCALE = 4;

export function clampEmojiScale(scale: number): number {
  return Math.min(MAX_EMOJI_SCALE, Math.max(MIN_EMOJI_SCALE, scale));
}

/**
 * Square area an emoji covers for a face box, in the same units as `box`.
 * Used by the renderer and by the editors' drag/resize hit boxes so they
 * always agree.
 */
export function getEmojiCoverRect(
  box: FaceBox,
  intensity: number,
  emojiScale = 1,
  offsetX = 0,
  offsetY = 0
): FaceBox {
  const strength = Math.max(0.05, Math.min(1, intensity / 100));
  const coverageScale = 0.9 + strength * 0.65;
  const size = Math.max(
    12,
    Math.max(box.width, box.height) * coverageScale * emojiScale
  );
  const centerX = box.x + box.width / 2 + offsetX;
  const centerY = box.y + box.height / 2 + offsetY;
  return { x: centerX - size / 2, y: centerY - size / 2, width: size, height: size };
}

function applyEmojiToRegion(
  targetCtx: CanvasRenderingContext2D,
  scaledBox: FaceBox,
  emoji: string,
  intensity: number,
  emojiScale = 1,
  offsetX = 0,
  offsetY = 0
): void {
  const sprite = getEmojiSprite(emoji);
  const rect = getEmojiCoverRect(
    scaledBox,
    intensity,
    emojiScale,
    offsetX,
    offsetY
  );
  const size = rect.width;
  const centerX = rect.x + size / 2;
  const centerY = rect.y + size / 2;
  const dx = rect.x;
  const dy = rect.y;

  targetCtx.save();
  if (sprite) {
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.imageSmoothingQuality = "high";
    targetCtx.drawImage(sprite, dx, dy, size, size);
  } else {
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";
    targetCtx.font = `${Math.round(size)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    targetCtx.fillText(emoji, centerX, centerY);
  }
  targetCtx.restore();
}

/**
 * Draw any `CanvasImageSource` (image, video frame, or canvas) onto `targetCanvas`
 * and apply individual per-face masks. Always draws cleanly from the unmodified source.
 */
export function renderFrameWithFaceMasks(
  targetCanvas: HTMLCanvasElement,
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  masks: FaceMaskItem[],
  targetWidth?: number,
  targetHeight?: number
): void {
  const outWidth = Math.max(1, Math.round(targetWidth ?? srcWidth));
  const outHeight = Math.max(1, Math.round(targetHeight ?? srcHeight));

  if (targetCanvas.width !== outWidth) targetCanvas.width = outWidth;
  if (targetCanvas.height !== outHeight) targetCanvas.height = outHeight;

  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, outWidth, outHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, outWidth, outHeight);

  if (masks.length === 0) return;

  const scale = outWidth / Math.max(1, srcWidth);

  for (const item of masks) {
    const scaledBox: FaceBox = {
      x: item.box.x * scale,
      y: item.box.y * scale,
      width: item.box.width * scale,
      height: item.box.height * scale,
    };

    const region = computePaddedRegion(scaledBox, outWidth, outHeight);

    switch (item.effect) {
      case "blur":
        applyBlurToRegion(
          ctx,
          source,
          srcWidth,
          srcHeight,
          region,
          scale,
          item.intensity
        );
        break;
      case "pixelate":
        applyPixelateToRegion(ctx, source, region, scale, item.intensity);
        break;
      case "solid":
        applySolidCoverToRegion(ctx, region, item.solidColor ?? "#0f172a");
        break;
      case "emoji":
        applyEmojiToRegion(
          ctx,
          scaledBox,
          item.emoji ?? "😊",
          item.intensity,
          item.emojiScale ?? 1,
          (item.emojiOffset?.x ?? 0) * scale,
          (item.emojiOffset?.y ?? 0) * scale
        );
        break;
    }
  }
}

/**
 * Render the source image onto `canvas` and apply the chosen redaction effect
 * only to selected face regions. Always redraws cleanly from the unmodified source
 * image to avoid cumulative blurring.
 */
export function renderProcessedCanvas(
  canvas: HTMLCanvasElement,
  sourceImage: HTMLImageElement,
  options: ProcessImageOptions,
  targetWidth?: number,
  targetHeight?: number
): void {
  const naturalWidth = sourceImage.naturalWidth || sourceImage.width;
  const naturalHeight = sourceImage.naturalHeight || sourceImage.height;

  const masks: FaceMaskItem[] = options.faces.map((face) => ({
    box: face.box,
    ...resolveFaceStyle(options, face.style),
    emojiScale: face.emojiScale,
    emojiOffset: face.emojiOffset,
  }));

  renderFrameWithFaceMasks(
    canvas,
    sourceImage,
    naturalWidth,
    naturalHeight,
    masks,
    targetWidth,
    targetHeight
  );
}

/**
 * Create a new offscreen canvas rendered at the source image's exact original dimensions.
 */
export function renderFullResolutionCanvas(
  sourceImage: HTMLImageElement,
  options: ProcessImageOptions
): HTMLCanvasElement {
  const naturalWidth = sourceImage.naturalWidth || sourceImage.width;
  const naturalHeight = sourceImage.naturalHeight || sourceImage.height;

  const canvas = document.createElement("canvas");
  renderProcessedCanvas(
    canvas,
    sourceImage,
    options,
    naturalWidth,
    naturalHeight
  );
  return canvas;
}
