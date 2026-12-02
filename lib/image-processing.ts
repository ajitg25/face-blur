import type { BlurEffect } from "@/types/editor";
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

function applyBlurToRegion(
  targetCtx: CanvasRenderingContext2D,
  sourceImage: HTMLImageElement,
  region: PaddedRegion,
  scale: number,
  intensity: number
): void {
  const imgW = sourceImage.naturalWidth || sourceImage.width;
  const imgH = sourceImage.naturalHeight || sourceImage.height;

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
  const sRight = Math.min(imgW, srcRegionX + srcRegionW + srcMargin);
  const sBottom = Math.min(imgH, srcRegionY + srcRegionH + srcMargin);
  const sw = Math.max(1, sRight - sx);
  const sh = Math.max(1, sBottom - sy);

  const workW = Math.max(1, Math.round(sw * scale));
  const workH = Math.max(1, Math.round(sh * scale));

  const workCanvas = document.createElement("canvas");
  workCanvas.width = workW;
  workCanvas.height = workH;
  const workCtx = workCanvas.getContext("2d");
  if (!workCtx) return;

  if (supportsCanvasFilter()) {
    workCtx.filter = `blur(${blurRadiusPx}px)`;
    workCtx.drawImage(sourceImage, sx, sy, sw, sh, 0, 0, workW, workH);
    workCtx.filter = "none";
  } else {
    const factor = Math.max(4, Math.round(4 + strength * 22));
    const smallW = Math.max(2, Math.round(workW / factor));
    const smallH = Math.max(2, Math.round(workH / factor));
    const smallCanvas = document.createElement("canvas");
    smallCanvas.width = smallW;
    smallCanvas.height = smallH;
    const smallCtx = smallCanvas.getContext("2d");
    if (smallCtx) {
      smallCtx.imageSmoothingEnabled = true;
      smallCtx.imageSmoothingQuality = "high";
      smallCtx.drawImage(sourceImage, sx, sy, sw, sh, 0, 0, smallW, smallH);
      workCtx.imageSmoothingEnabled = true;
      workCtx.imageSmoothingQuality = "high";
      workCtx.drawImage(smallCanvas, 0, 0, smallW, smallH, 0, 0, workW, workH);
    }
  }

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = region.width;
  maskCanvas.height = region.height;
  const maskCtx = maskCanvas.getContext("2d");
  if (!maskCtx) return;

  const offsetX = Math.round((srcRegionX - sx) * scale);
  const offsetY = Math.round((srcRegionY - sy) * scale);

  maskCtx.drawImage(
    workCanvas,
    offsetX,
    offsetY,
    region.width,
    region.height,
    0,
    0,
    region.width,
    region.height
  );

  maskCtx.globalCompositeOperation = "destination-in";
  const cx = region.width / 2;
  const cy = region.height / 2;
  const maxR = Math.max(cx, cy);

  maskCtx.save();
  maskCtx.translate(cx, cy);
  maskCtx.scale(cx / maxR, cy / maxR);
  const gradient = maskCtx.createRadialGradient(0, 0, maxR * 0.62, 0, 0, maxR);
  gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
  gradient.addColorStop(0.82, "rgba(0, 0, 0, 0.92)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  maskCtx.fillStyle = gradient;
  maskCtx.beginPath();
  maskCtx.arc(0, 0, maxR, 0, Math.PI * 2);
  maskCtx.fill();
  maskCtx.restore();

  targetCtx.drawImage(maskCanvas, region.x, region.y);
}

function applyPixelateToRegion(
  targetCtx: CanvasRenderingContext2D,
  sourceImage: HTMLImageElement,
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

  const tinyCanvas = document.createElement("canvas");
  tinyCanvas.width = downW;
  tinyCanvas.height = downH;
  const tinyCtx = tinyCanvas.getContext("2d");
  if (!tinyCtx) return;

  const sx = region.x / scale;
  const sy = region.y / scale;
  const sw = region.width / scale;
  const sh = region.height / scale;

  tinyCtx.imageSmoothingEnabled = true;
  tinyCtx.imageSmoothingQuality = "medium";
  tinyCtx.drawImage(sourceImage, sx, sy, sw, sh, 0, 0, downW, downH);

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
    tinyCanvas,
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

function applyEmojiToRegion(
  targetCtx: CanvasRenderingContext2D,
  scaledBox: FaceBox,
  emoji: string,
  intensity: number
): void {
  const sprite = getEmojiSprite(emoji);
  const strength = Math.max(0.05, Math.min(1, intensity / 100));
  // Default 72% maps to ~1.35x the detected face box so circular emojis cover hair/jawline cleanly.
  const coverageScale = 0.9 + strength * 0.65;
  const size = Math.max(12, Math.max(scaledBox.width, scaledBox.height) * coverageScale);

  const centerX = scaledBox.x + scaledBox.width / 2;
  const centerY = scaledBox.y + scaledBox.height / 2;
  const dx = centerX - size / 2;
  const dy = centerY - size / 2;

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

  const outWidth = Math.max(1, Math.round(targetWidth ?? naturalWidth));
  const outHeight = Math.max(1, Math.round(targetHeight ?? naturalHeight));

  if (canvas.width !== outWidth) canvas.width = outWidth;
  if (canvas.height !== outHeight) canvas.height = outHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, outWidth, outHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sourceImage, 0, 0, outWidth, outHeight);

  if (options.faces.length === 0) {
    return;
  }

  const scale = outWidth / naturalWidth;
  const solidColor = options.solidColor ?? "#0f172a";
  const faceEmoji = options.emoji ?? "😊";

  for (const face of options.faces) {
    const scaledBox: FaceBox = {
      x: face.box.x * scale,
      y: face.box.y * scale,
      width: face.box.width * scale,
      height: face.box.height * scale,
    };

    const region = computePaddedRegion(scaledBox, outWidth, outHeight);

    switch (options.effect) {
      case "blur":
        applyBlurToRegion(ctx, sourceImage, region, scale, options.intensity);
        break;
      case "pixelate":
        applyPixelateToRegion(ctx, sourceImage, region, scale, options.intensity);
        break;
      case "solid":
        applySolidCoverToRegion(ctx, region, solidColor);
        break;
      case "emoji":
        applyEmojiToRegion(ctx, scaledBox, faceEmoji, options.intensity);
        break;
    }
  }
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
  renderProcessedCanvas(canvas, sourceImage, options, naturalWidth, naturalHeight);
  return canvas;
}
