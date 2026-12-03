import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Conversion,
  ConversionCanceledError,
  Input,
  Mp4OutputFormat,
  QUALITY_HIGH,
  WebMOutputFormat,
} from "mediabunny";

import { trackEvent } from "@/lib/analytics";
import {
  renderFrameWithFaceMasks,
  type FaceMaskItem,
} from "@/lib/image-processing";
import { getPersonObservationAtTime } from "@/lib/video-tracking";
import type { TrackedPerson, VideoExportFormat } from "@/types/video";

export interface VideoExportOptions {
  file: File;
  people: TrackedPerson[];
  format: VideoExportFormat;
  originalFilename: string;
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

/**
 * Incrementally decode video frames via WebCodecs + Mediabunny, apply per-person
 * masks at each frame timestamp, re-encode, and mux with original audio intact.
 */
export function startVideoExport(
  options: VideoExportOptions
): VideoExportController {
  let activeConversion: Conversion | null = null;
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

    const createConversionForFormat = async (fmt: VideoExportFormat) => {
      const input = new Input({
        source: new BlobSource(options.file),
        formats: ALL_FORMATS,
      });

      const target = new BufferTarget();
      const outputFormat =
        fmt === "mp4"
          ? new Mp4OutputFormat({ fastStart: "in-memory" })
          : new WebMOutputFormat();

      const output = new (await import("mediabunny")).Output({
        format: outputFormat,
        target,
      });

      const conversion = await Conversion.init({
        input,
        output,
        showWarnings: false,
        video: {
          quality: QUALITY_HIGH,
          process: (sample) => {
            const width = Math.max(1, sample.displayWidth);
            const height = Math.max(1, sample.displayHeight);

            if (sourceCanvas.width !== width) sourceCanvas.width = width;
            if (sourceCanvas.height !== height) sourceCanvas.height = height;

            sourceCtx.clearRect(0, 0, width, height);
            sample.draw(sourceCtx, 0, 0, width, height);

            const masks: FaceMaskItem[] = [];
            for (const person of selectedPeople) {
              const obs = getPersonObservationAtTime(person, sample.timestamp);
              if (!obs) continue;
              masks.push({
                box: obs.box,
                effect: person.maskConfig.effect,
                intensity: person.maskConfig.intensity,
                solidColor: person.maskConfig.solidColor,
                emoji: person.maskConfig.emoji,
              });
            }

            renderFrameWithFaceMasks(
              outputCanvas,
              sourceCanvas,
              width,
              height,
              masks,
              width,
              height
            );

            return outputCanvas;
          },
        },
      });

      return { input, target, outputFormat, conversion };
    };

    let actualFormat: VideoExportFormat = options.format;
    let bundle = await createConversionForFormat(actualFormat);

    if (!bundle.conversion.isValid) {
      bundle.input.dispose();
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
      const buffer = bundle.target.buffer;
      if (!buffer) {
        throw new Error("Export completed without producing video output.");
      }

      const blob = new Blob([buffer], {
        type: bundle.outputFormat.mimeType,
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
    } finally {
      activeConversion = null;
      bundle.input.dispose();
    }
  })();

  return {
    promise,
    cancel: async () => {
      canceledByUser = true;
      if (activeConversion) {
        await activeConversion.cancel();
      }
    },
  };
}
