import { detectFacesInImage } from "@/lib/face-detection";
import {
  getEmojiCoverRect,
  renderFrameWithFaceMasks,
} from "@/lib/image-processing";
import { loadImageFromFile } from "@/lib/image-utils";
import type { FaceBox } from "@/types/face";

/**
 * Photos in stranger chat are masked on the device before anything is sent:
 * every detected face gets the sender's emoji, the image is re-encoded
 * (which drops EXIF/location data) and shrunk to fit a Realtime message.
 */

/** Supabase free plan caps a broadcast at 256 KB, so chunk well under it. */
export const IMAGE_CHUNK_CHARS = 60_000;
/** Largest encoded image we send or accept (as a data URL string). */
export const MAX_IMAGE_DATA_URL_CHARS = 240_000;
export const MAX_IMAGE_CHUNKS = Math.ceil(
  MAX_IMAGE_DATA_URL_CHARS / IMAGE_CHUNK_CHARS,
);
export const IMAGE_DATA_URL_PREFIX = "data:image/jpeg;base64,";

const MAX_SIDES = [1280, 1024, 800, 640];
const QUALITIES = [0.82, 0.7, 0.58];
/** Emoji cover strength, same scale as the editor's intensity slider. */
const EMOJI_INTENSITY = 85;

/** How far each face's emoji was dragged, in source-image pixels. */
export type EmojiOffsets = ReadonlyMap<number, { x: number; y: number }>;

/** The sender's choices for one photo. */
export interface ChatImageEdits {
  emoji: string;
  /** Face indexes left visible on purpose. */
  unmasked: ReadonlySet<number>;
  offsets: EmojiOffsets;
}

/** Where the emoji for `box` lands, as fractions of the image size. */
export function emojiRectFraction(
  box: FaceBox,
  imageWidth: number,
  imageHeight: number,
  offset = { x: 0, y: 0 },
) {
  const r = getEmojiCoverRect(box, EMOJI_INTENSITY, 1, offset.x, offset.y);
  return {
    left: r.x / imageWidth,
    top: r.y / imageHeight,
    width: r.width / imageWidth,
    height: r.height / imageHeight,
  };
}

/** Keep a dragged emoji's centre inside the photo. */
export function clampEmojiOffset(
  box: FaceBox,
  offset: { x: number; y: number },
  imageWidth: number,
  imageHeight: number,
) {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  return {
    x: Math.min(imageWidth - cx, Math.max(-cx, offset.x)),
    y: Math.min(imageHeight - cy, Math.max(-cy, offset.y)),
  };
}

export interface PreparedChatImage {
  image: HTMLImageElement;
  faces: FaceBox[];
  release: () => void;
}

/** Load a photo and find every face. Throws if either step fails. */
export async function prepareChatImage(file: File): Promise<PreparedChatImage> {
  const loaded = await loadImageFromFile(file);
  try {
    const faces = await detectFacesInImage(loaded.element);
    return {
      image: loaded.element,
      faces: faces.map((f) => f.box),
      release: () => URL.revokeObjectURL(loaded.url),
    };
  } catch (err) {
    URL.revokeObjectURL(loaded.url);
    throw err;
  }
}

function drawWatermark(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const text = "masked with maskit.space";
  const size = Math.max(
    11,
    Math.round(Math.min(canvas.width, canvas.height) * 0.028),
  );
  ctx.save();
  ctx.font = `600 ${size}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  const padX = size * 0.6;
  const padY = size * 0.4;
  const w = ctx.measureText(text).width + padX * 2;
  const h = size + padY * 2;
  const x = canvas.width - w - size * 0.6;
  const y = canvas.height - h - size * 0.6;
  ctx.fillStyle = "rgba(15, 23, 42, 0.62)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + h / 2 + 1);
  ctx.restore();
}

function masksFor(prepared: PreparedChatImage, edits: ChatImageEdits) {
  return prepared.faces.flatMap((box, i) =>
    edits.unmasked.has(i)
      ? []
      : [
          {
            box,
            effect: "emoji" as const,
            intensity: EMOJI_INTENSITY,
            emoji: edits.emoji,
            emojiOffset: edits.offsets.get(i),
          },
        ],
  );
}

/**
 * Draw the masked photo onto `canvas` at most `maxSide` px on its longest
 * side. Used for the live preview and for the final encode, so what the
 * sender sees is what gets sent.
 */
export function drawChatImage(
  canvas: HTMLCanvasElement,
  prepared: PreparedChatImage,
  edits: ChatImageEdits,
  maxSide = MAX_SIDES[0],
): void {
  const srcW = prepared.image.naturalWidth;
  const srcH = prepared.image.naturalHeight;
  const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
  renderFrameWithFaceMasks(
    canvas,
    prepared.image,
    srcW,
    srcH,
    masksFor(prepared, edits),
    srcW * scale,
    srcH * scale,
  );
  drawWatermark(canvas);
}

/** Encode the masked photo small enough to send. Returns a JPEG data URL. */
export function encodeChatImage(
  prepared: PreparedChatImage,
  edits: ChatImageEdits,
): string {
  const canvas = document.createElement("canvas");
  for (const maxSide of MAX_SIDES) {
    drawChatImage(canvas, prepared, edits, maxSide);
    for (const q of QUALITIES) {
      const url = canvas.toDataURL("image/jpeg", q);
      if (url.length <= MAX_IMAGE_DATA_URL_CHARS) return url;
    }
  }
  throw new Error("This photo is too detailed to send. Try another one.");
}

export function splitIntoChunks(dataUrl: string): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < dataUrl.length; i += IMAGE_CHUNK_CHARS) {
    chunks.push(dataUrl.slice(i, i + IMAGE_CHUNK_CHARS));
  }
  return chunks;
}

/** Accept only a complete, plain JPEG data URL of a sane size. */
export function isValidIncomingImage(dataUrl: string): boolean {
  return (
    dataUrl.length <= MAX_IMAGE_DATA_URL_CHARS &&
    dataUrl.startsWith(IMAGE_DATA_URL_PREFIX) &&
    /^[A-Za-z0-9+/=]+$/.test(dataUrl.slice(IMAGE_DATA_URL_PREFIX.length))
  );
}
