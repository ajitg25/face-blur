import { ALL_FORMATS, BlobSource, Input } from "mediabunny";

import { formatFileSize } from "@/lib/image-utils";
import type { FaceBox } from "@/types/face";
import type { VideoMetadata } from "@/types/video";

export const ACCEPTED_VIDEO_TYPES = [
  "video/mp4",
  "video/x-m4v",
  "video/quicktime",
  "video/webm",
  "video/x-matroska",
  "video/matroska",
  "video/mp2t",
  "video/3gpp",
  "video/3gpp2",
  "video/hevc",
  "video/h265",
] as const;

export const ACCEPTED_VIDEO_ACCEPT_ATTR =
  ".mp4,.m4v,.mov,.webm,.mkv,.ts,.m2ts,.mts,.3gp,.3g2,video/mp4,video/x-m4v,video/quicktime,video/webm,video/x-matroska,video/matroska,video/mp2t,video/3gpp,video/3gpp2";

export const MAX_VIDEO_FILE_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB
export const MAX_VIDEO_DURATION_SECONDS = 120; // 2 minutes

export type VideoValidationResult =
  | { valid: true; mimeType: string }
  | { valid: false; error: string };

const EXTENSION_VIDEO_MIME_MAP: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  mkv: "video/x-matroska",
  ts: "video/mp2t",
  m2ts: "video/mp2t",
  mts: "video/mp2t",
  "3gp": "video/3gpp",
  "3g2": "video/3gpp2",
};

const CODEC_DISPLAY_NAMES: Record<string, string> = {
  avc: "H.264",
  hevc: "HEVC",
  vp9: "VP9",
  vp8: "VP8",
  av1: "AV1",
  prores: "ProRes",
};

/** Format an internal Mediabunny codec key (e.g. "hevc") for UI badges and error messages. */
export function formatVideoCodecLabel(codec?: string | null): string | null {
  if (!codec) return null;
  const key = codec.toLowerCase();
  return CODEC_DISPLAY_NAMES[key] ?? codec.toUpperCase();
}

/** Resolve video MIME type from File.type or filename extension fallback. */
export function resolveVideoMimeType(file: File): string {
  const normalized = file.type.toLowerCase().split(";")[0].trim();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if ((ACCEPTED_VIDEO_TYPES as readonly string[]).includes(normalized)) {
    // Prefer container-specific extension MIME when browser reports raw codec MIME like video/hevc.
    if (
      (normalized === "video/hevc" || normalized === "video/h265") &&
      EXTENSION_VIDEO_MIME_MAP[ext]
    ) {
      return EXTENSION_VIDEO_MIME_MAP[ext];
    }
    return normalized;
  }
  return EXTENSION_VIDEO_MIME_MAP[ext] ?? "";
}

/** Validate video format and file size before loading into browser memory. */
export function validateVideoFile(file: File): VideoValidationResult {
  const mimeType = resolveVideoMimeType(file);
  if (!mimeType) {
    return {
      valid: false,
      error:
        "Unsupported video format. Please choose an MP4, MOV, WebM, MKV, M4V, or TS video.",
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

interface MediabunnyProbeResult {
  container: string | null;
  hasVideoTrack: boolean;
  codec: string | null;
  webCodecsDecodable: boolean;
  duration: number;
  width: number;
  height: number;
  hasAudio: boolean;
}

async function probeWithMediabunny(
  file: File
): Promise<MediabunnyProbeResult | null> {
  let input: Input | null = null;
  try {
    input = new Input({
      source: new BlobSource(file),
      formats: ALL_FORMATS,
    });
    const format = await input.getFormat().catch(() => null);
    const videoTrack = await input.getPrimaryVideoTrack();
    const audioTrack = await input.getPrimaryAudioTrack();
    const hasAudio = audioTrack !== null;

    if (!videoTrack) {
      return {
        container: format?.name ?? null,
        hasVideoTrack: false,
        codec: null,
        webCodecsDecodable: false,
        duration: 0,
        width: 0,
        height: 0,
        hasAudio,
      };
    }

    const [codec, webCodecsDecodable, duration, rotation, sqW, sqH] =
      await Promise.all([
        videoTrack.getCodec().catch(() => null),
        videoTrack.canDecode().catch(() => false),
        videoTrack
          .computeDuration()
          .catch(() => input!.computeDuration().catch(() => 0)),
        videoTrack.getRotation().catch(() => 0 as const),
        videoTrack.getSquarePixelWidth().catch(() => 0),
        videoTrack.getSquarePixelHeight().catch(() => 0),
      ]);

    const [width, height] =
      rotation % 180 === 0 ? [sqW, sqH] : [sqH, sqW];

    return {
      container: format?.name ?? null,
      hasVideoTrack: true,
      codec,
      webCodecsDecodable,
      duration,
      width,
      height,
      hasAudio,
    };
  } catch {
    return null;
  } finally {
    input?.dispose();
  }
}

async function probeWithVideoElement(
  url: string
): Promise<
  | { playable: true; duration: number; width: number; height: number }
  | { playable: false }
> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (
      result:
        | { playable: true; duration: number; width: number; height: number }
        | { playable: false }
    ) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onloadeddata = null;
      video.onerror = null;
      video.src = "";
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      if (
        video.readyState >= 1 &&
        Number.isFinite(video.duration) &&
        video.duration > 0 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        finish({
          playable: true,
          duration: video.duration,
          width: video.videoWidth,
          height: video.videoHeight,
        });
      } else {
        finish({ playable: false });
      }
    }, 6000);

    video.onloadedmetadata = () => {
      // Audio-only decode (e.g. MKV/MOV with unsupported video codec like HEVC): fail fast.
      if (!video.videoWidth || !video.videoHeight) {
        finish({ playable: false });
      }
    };

    video.onloadeddata = () => {
      const duration = video.duration;
      const width = video.videoWidth;
      const height = video.videoHeight;
      if (
        !Number.isFinite(duration) ||
        duration <= 0 ||
        !width ||
        !height
      ) {
        finish({ playable: false });
        return;
      }
      finish({ playable: true, duration, width, height });
    };

    video.onerror = () => {
      finish({ playable: false });
    };

    video.src = url;
  });
}

function buildUnsupportedCodecError(mbProbe: MediabunnyProbeResult | null): string {
  if (mbProbe && !mbProbe.hasVideoTrack) {
    return "This video has no decodable visual track.";
  }
  if (mbProbe?.codec === "hevc") {
    return "Your browser cannot decode HEVC (H.265) video on this device. Try Safari, Chrome or Edge with HEVC support, or convert the clip to H.264 MP4.";
  }
  if (mbProbe?.codec) {
    const label = formatVideoCodecLabel(mbProbe.codec);
    return `Your browser could not decode this ${label} video codec. Try converting the clip to H.264 MP4 or VP9 WebM.`;
  }
  return "Your browser could not decode this video format or codec. Try an MP4, MOV, WebM, or MKV clip with H.264, HEVC, VP9, or AV1.";
}

/**
 * Load video metadata locally in the browser, verify decoding support via native
 * `<video>` or Mediabunny WebCodecs, enforce the 2-minute duration limit, and detect audio.
 */
export async function loadVideoFromFile(file: File): Promise<LoadedVideoResult> {
  const validation = validateVideoFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const url = URL.createObjectURL(file);

  try {
    const [nativeProbe, mbProbe] = await Promise.all([
      probeWithVideoElement(url),
      probeWithMediabunny(file),
    ]);

    let duration: number;
    let width: number;
    let height: number;
    let nativePlayable: boolean;

    if (nativeProbe.playable) {
      duration = nativeProbe.duration;
      width = nativeProbe.width;
      height = nativeProbe.height;
      nativePlayable = true;
    } else if (
      mbProbe &&
      mbProbe.hasVideoTrack &&
      mbProbe.webCodecsDecodable &&
      Number.isFinite(mbProbe.duration) &&
      mbProbe.duration > 0 &&
      mbProbe.width > 0 &&
      mbProbe.height > 0
    ) {
      duration = mbProbe.duration;
      width = mbProbe.width;
      height = mbProbe.height;
      nativePlayable = false;
    } else {
      throw new Error(buildUnsupportedCodecError(mbProbe));
    }

    if (duration > MAX_VIDEO_DURATION_SECONDS) {
      throw new Error(
        `Video is ${formatDuration(duration)} long. Initial maximum duration is 2 minutes.`
      );
    }

    return {
      url,
      metadata: {
        name: file.name,
        type: validation.mimeType,
        size: file.size,
        duration,
        width,
        height,
        hasAudio: mbProbe?.hasAudio ?? true,
        codec: mbProbe?.codec ?? null,
        container: mbProbe?.container ?? null,
        nativePlayable,
        webCodecsDecodable: mbProbe?.webCodecsDecodable ?? false,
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
