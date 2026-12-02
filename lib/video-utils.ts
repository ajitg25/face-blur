import { ALL_FORMATS, BlobSource, Input } from "mediabunny";

import { formatFileSize } from "@/lib/image-utils";
import type { FaceBox } from "@/types/face";
import type { VideoMetadata } from "@/types/video";

export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/webm"] as const;
export const ACCEPTED_VIDEO_ACCEPT_ATTR =
  ".mp4,.webm,video/mp4,video/webm";

export const MAX_VIDEO_FILE_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB
export const MAX_VIDEO_DURATION_SECONDS = 120; // 2 minutes

export type VideoValidationResult =
  | { valid: true; mimeType: string }
  | { valid: false; error: string };

const EXTENSION_VIDEO_MIME_MAP: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
};

/** Resolve video MIME type from File.type or filename extension fallback. */
export function resolveVideoMimeType(file: File): string {
  const normalized = file.type.toLowerCase().split(";")[0].trim();
  if ((ACCEPTED_VIDEO_TYPES as readonly string[]).includes(normalized)) {
    return normalized;
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_VIDEO_MIME_MAP[ext] ?? "";
}

/** Validate video format and file size before loading into browser memory. */
export function validateVideoFile(file: File): VideoValidationResult {
  const mimeType = resolveVideoMimeType(file);
  if (!mimeType) {
    return {
      valid: false,
      error: "Unsupported video format. Please choose an MP4 or WebM video.",
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: "This video file appears to be empty.",
    };
  }

  if (file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Video is too large (${formatFileSize(file.size)}). Initial limit is 250 MB.`,
    };
  }

  return { valid: true, mimeType };
}

export interface LoadedVideoResult {
  url: string;
  metadata: VideoMetadata;
}

/**
 * Load video metadata locally in the browser, verify browser decoding support,
 * enforce the 2-minute duration limit, and detect whether an audio track exists.
 */
export async function loadVideoFromFile(file: File): Promise<LoadedVideoResult> {
  const validation = validateVideoFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const url = URL.createObjectURL(file);

  try {
    const probe = await new Promise<{
      duration: number;
      width: number;
      height: number;
    }>((resolve, reject) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.muted = true;
      video.playsInline = true;

      const cleanup = () => {
        video.onloadedmetadata = null;
        video.onerror = null;
        video.src = "";
      };

      video.onloadedmetadata = () => {
        const duration = video.duration;
        const width = video.videoWidth;
        const height = video.videoHeight;
        cleanup();

        if (!Number.isFinite(duration) || duration <= 0) {
          reject(new Error("Could not read a valid duration from this video."));
          return;
        }
        if (!width || !height) {
          reject(new Error("This video has no decodable visual track."));
          return;
        }
        resolve({ duration, width, height });
      };

      video.onerror = () => {
        cleanup();
        reject(
          new Error(
            "Your browser could not decode this video codec. Try an H.264 MP4 or VP9 WebM."
          )
        );
      };

      video.src = url;
    });

    if (probe.duration > MAX_VIDEO_DURATION_SECONDS) {
      throw new Error(
        `Video is ${formatDuration(probe.duration)} long. Initial maximum duration is 2 minutes.`
      );
    }

    let hasAudio = false;
    try {
      const input = new Input({
        source: new BlobSource(file),
        formats: ALL_FORMATS,
      });
      try {
        const audioTrack = await input.getPrimaryAudioTrack();
        hasAudio = audioTrack !== null;
      } finally {
        input.dispose();
      }
    } catch {
      // Fallback safely if container inspection cannot read audio metadata.
      hasAudio = true;
    }

    return {
      url,
      metadata: {
        name: file.name,
        type: validation.mimeType,
        size: file.size,
        duration: probe.duration,
        width: probe.width,
        height: probe.height,
        hasAudio,
      },
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/** Generate a square padded face thumbnail from a video frame canvas. */
export function createCanvasFaceThumbnail(
  sourceCanvas: HTMLCanvasElement | OffscreenCanvas | HTMLVideoElement,
  srcWidth: number,
  srcHeight: number,
  box: FaceBox,
  thumbnailSize = 128
): string {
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
  if (sx + sw > srcWidth) sw = Math.max(1, srcWidth - sx);
  if (sy + sh > srcHeight) sh = Math.max(1, srcHeight - sy);

  const canvas = document.createElement("canvas");
  canvas.width = thumbnailSize;
  canvas.height = thumbnailSize;

  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, thumbnailSize, thumbnailSize);

  const scale = Math.min(thumbnailSize / sw, thumbnailSize / sh);
  const dw = Math.round(sw * scale);
  const dh = Math.round(sh * scale);
  const dx = Math.round((thumbnailSize - dw) / 2);
  const dy = Math.round((thumbnailSize - dh) / 2);

  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, dx, dy, dw, dh);

  return canvas.toDataURL("image/jpeg", 0.84);
}

/** Format seconds into `m:ss` (or `h:mm:ss` if >= 1 hour). */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/** Format seconds with tenths (`0:12.4`) for editor playhead precision. */
export function formatTimestampPrecise(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00.0";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${mins}:${String(secs).padStart(2, "0")}.${tenths}`;
}
