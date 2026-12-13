import { trackEvent } from "@/lib/analytics";
import {
  renderFullResolutionCanvas,
  type ProcessImageOptions,
} from "@/lib/image-processing";
import type { ExportFormat } from "@/types/editor";

const JPEG_EXPORT_QUALITY = 0.92;

/** Derive a clean output filename while preserving the base name. */
export function buildExportFilename(
  originalName: string,
  format: ExportFormat
): string {
  const dotIndex = originalName.lastIndexOf(".");
  const baseName =
    dotIndex > 0 ? originalName.slice(0, dotIndex) : originalName || "image";
  const sanitized = baseName
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-|-$/g, "");
  const ext = format === "png" ? "png" : "jpg";
  return `${sanitized || "image"}-maskit.${ext}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Failed to encode image in the browser."));
        }
      },
      mimeType,
      quality
    );
  });
}

/**
 * Render the processed image at full original dimensions and trigger a local
 * browser download in PNG or JPEG format.
 */
export async function exportProcessedImage(
  sourceImage: HTMLImageElement,
  options: ProcessImageOptions,
  format: ExportFormat,
  originalFilename: string
): Promise<{ filename: string; width: number; height: number; size: number }> {
  const canvas = renderFullResolutionCanvas(sourceImage, options);
  const mimeType = format === "png" ? "image/png" : "image/jpeg";
  const quality = format === "jpeg" ? JPEG_EXPORT_QUALITY : undefined;

  const blob = await canvasToBlob(canvas, mimeType, quality);
  const filename = buildExportFilename(originalFilename, format);

  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  trackEvent("image_exported", {
    format,
    effect: options.effect,
    faces_hidden: options.faces.length,
  });

  return {
    filename,
    width: canvas.width,
    height: canvas.height,
    size: blob.size,
  };
}

/**
 * Render the processed image at full original dimensions and copy it to the
 * system clipboard as a PNG blob.
 */
export async function copyProcessedImageToClipboard(
  sourceImage: HTMLImageElement,
  options: ProcessImageOptions
): Promise<void> {
  if (
    typeof ClipboardItem === "undefined" ||
    !navigator.clipboard?.write ||
    typeof navigator.clipboard.write !== "function"
  ) {
    throw new Error("This browser can't copy images to the clipboard.");
  }

  const canvas = renderFullResolutionCanvas(sourceImage, options);
  const blob = await canvasToBlob(canvas, "image/png");

  try {
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": blob }),
    ]);
  } catch {
    throw new Error("Couldn't copy the image. Your browser may have blocked clipboard access.");
  }

  trackEvent("image_copied", {
    effect: options.effect,
    faces_hidden: options.faces.length,
  });
}
