import type { ImageMetadata } from "@/types/editor";
import type { FaceBox } from "@/types/face";

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ACCEPTED_IMAGE_ACCEPT_ATTR =
  ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
export const ACCEPTED_EXTENSIONS = ACCEPTED_IMAGE_ACCEPT_ATTR;

export const MAX_IMAGE_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_FILE_SIZE = MAX_IMAGE_FILE_SIZE_BYTES;
export const MAX_IMAGE_DIMENSION_PX = 12000;

export type FileValidationResult =
  | { valid: true; ok: true }
  | { valid: false; ok: false; error: string };

const EXTENSION_MIME_MAP: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/** Resolve MIME type using File.type or filename extension fallback. */
export function resolveImageMimeType(file: File): string {
  const normalizedType = file.type.toLowerCase();
  if (normalizedType === "image/jpg") return "image/jpeg";
  if ((ACCEPTED_IMAGE_TYPES as readonly string[]).includes(normalizedType)) {
    return normalizedType;
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_MIME_MAP[ext] ?? "";
}

/** Validate image file type and size before reading into browser memory. */
export function validateImageFile(file: File): FileValidationResult {
  const mimeType = resolveImageMimeType(file);
  if (!mimeType) {
    return {
      valid: false,
      ok: false,
      error:
        "Unsupported file format. Please choose a JPG, JPEG, PNG, or WebP image.",
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      ok: false,
      error: "This file appears to be empty. Please choose a valid image.",
    };
  }

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return {
      valid: false,
      ok: false,
      error: `Image is too large (${formatFileSize(file.size)}). Maximum supported size is 25 MB.`,
    };
  }

  return { valid: true, ok: true };
}

export interface LoadedImageResult {
  url: string;
  element: HTMLImageElement;
  metadata: ImageMetadata;
}

/** Load an image file into an HTMLImageElement using a managed object URL. */
export async function loadImageFromFile(file: File): Promise<LoadedImageResult> {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const url = URL.createObjectURL(file);

  try {
    const element = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(
          new Error("Could not decode this image. The file may be corrupted.")
        );
      img.src = url;
    });

    if (element.decode) {
      await element.decode().catch(() => {
        // onload already succeeded; ignore decode edge errors in older engines.
      });
    }

    const width = element.naturalWidth;
    const height = element.naturalHeight;

    if (!width || !height) {
      throw new Error("Image has invalid dimensions.");
    }

    if (width > MAX_IMAGE_DIMENSION_PX || height > MAX_IMAGE_DIMENSION_PX) {
      throw new Error(
        `Image dimensions (${width} × ${height}) exceed the ${MAX_IMAGE_DIMENSION_PX}px browser limit.`
      );
    }

    const metadata: ImageMetadata = {
      name: file.name,
      type: resolveImageMimeType(file),
      size: file.size,
      width,
      height,
    };

    return { url, element, metadata };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/** Generate a square padded face thumbnail encoded as a JPEG data URL. */
export function createFaceThumbnail(
  image: HTMLImageElement,
  box: FaceBox,
  thumbnailSize = 128
): string {
  const imgW = image.naturalWidth || image.width;
  const imgH = image.naturalHeight || image.height;

  const paddingFactor = 0.28;
  const maxSide = Math.max(box.width, box.height);
  const paddedSide = Math.max(
    16,
    Math.round(maxSide * (1 + paddingFactor * 2))
  );

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;

  let sx = Math.round(centerX - paddedSide / 2);
  let sy = Math.round(centerY - paddedSide / 2);
  let sw = paddedSide;
  let sh = paddedSide;

  if (sx < 0) sx = 0;
  if (sy < 0) sy = 0;
  if (sx + sw > imgW) sw = Math.max(1, imgW - sx);
  if (sy + sh > imgH) sh = Math.max(1, imgH - sy);

  const canvas = document.createElement("canvas");
  canvas.width = thumbnailSize;
  canvas.height = thumbnailSize;

  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, thumbnailSize, thumbnailSize);

  const scale = Math.min(thumbnailSize / sw, thumbnailSize / sh);
  const dw = Math.round(sw * scale);
  const dh = Math.round(sh * scale);
  const dx = Math.round((thumbnailSize - dw) / 2);
  const dy = Math.round((thumbnailSize - dh) / 2);

  ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);

  return canvas.toDataURL("image/jpeg", 0.86);
}

/** Format byte count into human-readable units. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export const formatBytes = formatFileSize;

/** Format pixel dimensions consistently. */
export function formatDimensions(width: number, height: number): string {
  return `${width.toLocaleString()} × ${height.toLocaleString()} px`;
}
