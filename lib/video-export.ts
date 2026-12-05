import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  CanvasSource,
  Conversion,
  ConversionCanceledError,
  getFirstEncodableVideoCodec,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  WebMOutputFormat,
} from "mediabunny";

import { trackEvent } from "@/lib/analytics";
import {
  renderFrameWithFaceMasks,
  type FaceMaskItem,
} from "@/lib/image-processing";
import { getPersonObservationAtTime } from "@/lib/video-tracking";
import { formatVideoCodecLabel } from "@/lib/video-utils";
import type { TrackedPerson, VideoExportFormat } from "@/types/video";

export interface VideoExportOptions {
  file: File;
  people: TrackedPerson[];
  format: VideoExportFormat;
  originalFilename: string;
  duration?: number;
  width?: number;
  height?: number;
  hasAudio?: boolean;
  codec?: string | null;
  nativePlayable?: boolean;
  onProgress?: (progress: number) => void;
  onFormatFallback?: (actualFormat: VideoExportFormat) => void;
}

export interface VideoExportController {
  promise: Promise<{
    filename: string;
    format: VideoExportFormat;
    size: number;
  }>;
  cancel: () => Promise<void>;
}

function toEvenDimension(value: number): number {
  const rounded = Math.max(2, Math.round(value));
  return rounded % 2 === 0 ? rounded : rounded + 1;
}

function buildVideoExportFilename(
  originalName: string,
  format: VideoExportFormat
): string {
  const dotIndex = originalName.lastIndexOf(".");
  const baseName =
    dotIndex > 0 ? originalName.slice(0, dotIndex) : originalName || "video";
  const sanitized = baseName
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${sanitized || "video"}-maskit.${format}`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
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
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
}

function collectMasksAtTime(
  selectedPeople: TrackedPerson[],
  timestamp: number
): FaceMaskItem[] {
  const masks: FaceMaskItem[] = [];
  for (const person of selectedPeople) {
    const obs = getPersonObservationAtTime(person, timestamp);
    if (!obs) continue;
    masks.push({
      box: obs.box,
      effect: person.maskConfig.effect,
      intensity: person.maskConfig.intensity,
      solidColor: person.maskConfig.solidColor,
      emoji: person.maskConfig.emoji,
    });
  }
  return masks;
}

function createOutputFormat(fmt: VideoExportFormat) {
  return fmt === "mp4"
    ? new Mp4OutputFormat({ fastStart: "in-memory" })
    : new WebMOutputFormat();
}

async function seekVideoElement(
  video: HTMLVideoElement,
  timestamp: number,
  isCanceled: () => boolean
): Promise<void> {
  if (Math.abs(video.currentTime - timestamp) < 0.001) return;
  await new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("Could not decode video frame during export."));
    };
    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    video.currentTime = timestamp;
    if (isCanceled()) {
      cleanup();
      resolve();
    }
  });
}

/**
 * Fallback export pipeline when the browser's `<video>` element can decode
 * the source video (e.g. a codec/profile unsupported by WebCodecs VideoDecoder)
 * while `VideoEncoder` is available for encoding the masked frames.
 */
async function runVideoElementFallbackExport(
  options: VideoExportOptions,
  selectedPeople: TrackedPerson[],
  sourceCanvas: HTMLCanvasElement,
  sourceCtx: CanvasRenderingContext2D,
  outputCanvas: HTMLCanvasElement,
  isCanceled: () => boolean,
  registerCancelHandler: (handler: () => Promise<void>) => void
): Promise<{
  buffer: ArrayBuffer;
  mimeType: string;
  format: VideoExportFormat;
}> {
  const duration = options.duration ?? 0;
  const rawWidth = Math.max(2, Math.round(options.width ?? 0));
  const rawHeight = Math.max(2, Math.round(options.height ?? 0));
  if (duration <= 0 || rawWidth <= 0 || rawHeight <= 0) {
    throw new Error("Missing video dimensions or duration for export.");
  }

  const outWidth = toEvenDimension(rawWidth);
  const outHeight = toEvenDimension(rawHeight);
  sourceCanvas.width = rawWidth;
  sourceCanvas.height = rawHeight;
  outputCanvas.width = outWidth;
  outputCanvas.height = outHeight;

  let actualFormat: VideoExportFormat = options.format;
  let outputFormat = createOutputFormat(actualFormat);
  let encodableCodec = await getFirstEncodableVideoCodec(
    outputFormat.getSupportedVideoCodecs(),
    { width: outWidth, height: outHeight, quality: QUALITY_HIGH }
  );

  if (!encodableCodec) {
    const fallbackFormat: VideoExportFormat =
      actualFormat === "mp4" ? "webm" : "mp4";
    const altOutputFormat = createOutputFormat(fallbackFormat);
    const altCodec = await getFirstEncodableVideoCodec(
      altOutputFormat.getSupportedVideoCodecs(),
      { width: outWidth, height: outHeight, quality: QUALITY_HIGH }
    );
    if (!altCodec) {
      throw new Error(
        "Your browser lacks a compatible WebCodecs video encoder for this clip."
      );
    }
    actualFormat = fallbackFormat;
    outputFormat = altOutputFormat;
    encodableCodec = altCodec;
    options.onFormatFallback?.(actualFormat);
  }

  const target = new BufferTarget();
  const output = new Output({ format: outputFormat, target });

  const canvasSource = new CanvasSource(outputCanvas, {
    codec: encodableCodec,
    quality: QUALITY_HIGH,
  });
  output.addVideoTrack(canvasSource);

  let audioInput: Input | null = null;
  let audioConversion: Conversion | null = null;
  if (options.hasAudio !== false) {
    try {
      audioInput = new Input({
        source: new BlobSource(options.file),
        formats: ALL_FORMATS,
      });
      const candidate = await Conversion.init({
        input: audioInput,
        output,
        composable: true,
        showWarnings: false,
        video: { discard: true },
      });
      if (candidate.utilizedTracks.length > 0) {
        audioConversion = candidate;
      } else {
        audioInput.dispose();
        audioInput = null;
      }
    } catch {
      audioInput?.dispose();
      audioInput = null;
      audioConversion = null;
    }
  }

  const objectUrl = URL.createObjectURL(options.file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = objectUrl;

  registerCancelHandler(async () => {
    if (audioConversion) {
      await audioConversion.cancel().catch(() => {});
    }
    await output.cancel().catch(() => {});
  });

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () =>
        reject(new Error("Could not open video for fallback export."));
      if (video.readyState >= 2) resolve();
    });

    if (isCanceled()) {
      throw new ConversionCanceledError("Video export canceled.");
    }

    await output.start();
    const audioPromise = audioConversion
      ? audioConversion.execute()
      : Promise.resolve();

    const fps = 30;
    const frameStep = 1 / fps;
    const totalFrames = Math.max(1, Math.ceil(duration * fps));

    for (let i = 0; i < totalFrames; i++) {
      if (isCanceled()) {
        throw new ConversionCanceledError("Video export canceled.");
      }

      const t = Math.min(duration - 0.005, i * frameStep);
      const frameDuration =
        i === totalFrames - 1 ? Math.max(0.01, duration - t) : frameStep;

      await seekVideoElement(video, t, isCanceled);
      if (isCanceled()) {
        throw new ConversionCanceledError("Video export canceled.");
      }

      sourceCtx.clearRect(0, 0, rawWidth, rawHeight);
      sourceCtx.drawImage(video, 0, 0, rawWidth, rawHeight);

      const masks = collectMasksAtTime(selectedPeople, t);
      renderFrameWithFaceMasks(
        outputCanvas,
        sourceCanvas,
        rawWidth,
        rawHeight,
        masks,
        outWidth,
        outHeight
      );

      await canvasSource.add(t, frameDuration);
      options.onProgress?.(Math.min(0.96, (i + 1) / totalFrames));
    }

    canvasSource.close();
    await audioPromise;
    await output.finalize();

    if (!target.buffer) {
      throw new Error("Export completed without producing video output.");
    }

    return {
      buffer: target.buffer,
      mimeType: outputFormat.mimeType,
      format: actualFormat,
    };
  } finally {
    video.src = "";
    URL.revokeObjectURL(objectUrl);
    audioInput?.dispose();
  }
}

/**
 * Incrementally decode video frames via WebCodecs + Mediabunny, apply per-person
 * masks at each frame timestamp, re-encode, and mux with original audio intact.
 */
export function startVideoExport(
  options: VideoExportOptions
): VideoExportController {
  let activeConversion: Conversion | null = null;
  let customCancelHandler: (() => Promise<void>) | null = null;
  let canceledByUser = false;

  const promise = (async () => {
    if (
      typeof window === "undefined" ||
      typeof VideoEncoder === "undefined" ||
      typeof VideoDecoder === "undefined"
    ) {
      throw new Error(
        "Your browser does not support WebCodecs video export. Try recent Chrome, Edge, Safari, or Firefox."
      );
    }

    const selectedPeople = options.people.filter((p) => p.selected);
    const sourceCanvas = document.createElement("canvas");
    const sourceCtx = sourceCanvas.getContext("2d");
    const outputCanvas = document.createElement("canvas");

    if (!sourceCtx) {
      throw new Error("Could not initialize 2D canvas for video export.");
    }

    const processedWidth =
      options.width && options.width > 0
        ? toEvenDimension(options.width)
        : undefined;
    const processedHeight =
      options.height && options.height > 0
        ? toEvenDimension(options.height)
        : undefined;

    const createConversionForFormat = async (fmt: VideoExportFormat) => {
      const input = new Input({
        source: new BlobSource(options.file),
        formats: ALL_FORMATS,
      });

      const target = new BufferTarget();
      const outputFormat = createOutputFormat(fmt);
      const output = new Output({
        format: outputFormat,
        target,
      });

      const conversion = await Conversion.init({
        input,
        output,
        showWarnings: false,
        video: {
          quality: QUALITY_HIGH,
          processedWidth,
          processedHeight,
          process: (sample) => {
            const rawW = Math.max(2, sample.displayWidth);
            const rawH = Math.max(2, sample.displayHeight);
            const outW = toEvenDimension(rawW);
            const outH = toEvenDimension(rawH);

            if (sourceCanvas.width !== rawW) sourceCanvas.width = rawW;
            if (sourceCanvas.height !== rawH) sourceCanvas.height = rawH;

            sourceCtx.clearRect(0, 0, rawW, rawH);
            sample.draw(sourceCtx, 0, 0, rawW, rawH);

            const masks = collectMasksAtTime(selectedPeople, sample.timestamp);
            renderFrameWithFaceMasks(
              outputCanvas,
              sourceCanvas,
              rawW,
              rawH,
              masks,
              outW,
              outH
            );

            return outputCanvas;
          },
        },
      });

      return { input, target, outputFormat, conversion };
    };

    let actualFormat: VideoExportFormat = options.format;
    let bundle = await createConversionForFormat(actualFormat);

    let buffer: ArrayBuffer | null = null;
    let outputMimeType = bundle.outputFormat.mimeType;

    if (!bundle.conversion.isValid) {
      const videoDiscardReason = bundle.conversion.discardedTracks.find(
        (d) => d.track.isVideoTrack()
      )?.reason;

      bundle.input.dispose();

      if (
        videoDiscardReason === "undecodable_source_codec" ||
        videoDiscardReason === "unknown_source_codec"
      ) {
        if (options.nativePlayable) {
          const fallbackResult = await runVideoElementFallbackExport(
            options,
            selectedPeople,
            sourceCanvas,
            sourceCtx,
            outputCanvas,
            () => canceledByUser,
            (handler) => {
              customCancelHandler = handler;
            }
          );
          buffer = fallbackResult.buffer;
          outputMimeType = fallbackResult.mimeType;
          actualFormat = fallbackResult.format;
        } else {
          const codecLabel = formatVideoCodecLabel(options.codec);
          throw new Error(
            codecLabel
              ? `Your browser's WebCodecs decoder cannot decode ${codecLabel} for export.`
              : "Your browser's WebCodecs decoder cannot decode this video codec for export."
          );
        }
      } else {
        const fallbackFormat: VideoExportFormat =
          actualFormat === "mp4" ? "webm" : "mp4";
        const fallbackBundle = await createConversionForFormat(fallbackFormat);
        if (!fallbackBundle.conversion.isValid) {
          fallbackBundle.input.dispose();
          throw new Error(
            "Your browser lacks a compatible WebCodecs video encoder for this clip."
          );
        }
        bundle = fallbackBundle;
        actualFormat = fallbackFormat;
        options.onFormatFallback?.(actualFormat);
      }
    }

    if (!buffer) {
      if (canceledByUser) {
        bundle.input.dispose();
        throw new ConversionCanceledError("Video export canceled.");
      }

      activeConversion = bundle.conversion;
      bundle.conversion.onProgress = (progress) => {
        options.onProgress?.(Math.min(1, Math.max(0, progress)));
      };

      try {
        await bundle.conversion.execute();
        buffer = bundle.target.buffer;
        outputMimeType = bundle.outputFormat.mimeType;
      } finally {
        activeConversion = null;
        bundle.input.dispose();
      }
    }

    if (!buffer) {
      throw new Error("Export completed without producing video output.");
    }

    const blob = new Blob([buffer], {
      type: outputMimeType,
    });
    const filename = buildVideoExportFilename(
      options.originalFilename,
      actualFormat
    );

    triggerBlobDownload(blob, filename);

    trackEvent("video_exported", {
      format: actualFormat,
      people_masked: selectedPeople.length,
    });

    return {
      filename,
      format: actualFormat,
      size: blob.size,
    };
  })();

  return {
    promise,
    cancel: async () => {
      canceledByUser = true;
      if (activeConversion) {
        await activeConversion.cancel();
      }
      if (customCancelHandler) {
        await customCancelHandler();
      }
    },
  };
}
