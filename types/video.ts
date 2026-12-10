import type { EmojiPlacement, MaskStyle } from "@/types/editor";
import type { FaceBox } from "@/types/face";

/** Supported video export container formats. */
export type VideoExportFormat = "mp4" | "webm";

/** Lifecycle of the on-device video face detection & tracking pipeline. */
export type VideoDetectionStatus =
  | "idle"
  | "extracting"
  | "detecting"
  | "tracking"
  | "ready"
  | "error"
  | "canceled";

/** Lifecycle of the WebCodecs/Mediabunny video export pipeline. */
export type VideoExportStatus =
  | "idle"
  | "exporting"
  | "success"
  | "error"
  | "canceled";

/** Metadata describing the uploaded video loaded into the editor. */
export interface VideoMetadata {
  name: string;
  type: string;
  size: number;
  duration: number;
  width: number;
  height: number;
  hasAudio: boolean;
  /** Video codec detected by Mediabunny (e.g. "avc", "hevc", "vp9", "av1", "vp8", "prores"). */
  codec?: string | null;
  /** Container format name detected by Mediabunny (e.g. "MP4", "QuickTime File Format", "Matroska"). */
  container?: string | null;
  /** Whether the browser <video> element can decode and play this file natively. */
  nativePlayable?: boolean;
  /** Whether WebCodecs (via Mediabunny) can decode the primary video track. */
  webCodecsDecodable?: boolean;
}

/** Per-person masking configuration applied across the person's track. */
/**
 * `emojiOffset` is a fraction of the tracked box size, so the emoji follows
 * the face as it grows/shrinks over time.
 */
export interface PersonMaskConfig extends MaskStyle, EmojiPlacement {}

/** Single timestamped observation of a tracked person in video display pixels. */
export interface TrackedObservation {
  timestamp: number;
  box: FaceBox;
  confidence: number;
  isInterpolated?: boolean;
  isUncertain?: boolean;
  isManual?: boolean;
}

/** Continuous time interval on the video timeline. */
export interface TrackingInterval {
  start: number;
  end: number;
  uncertain?: boolean;
}

/** A tracked individual identified across the video. */
export interface TrackedPerson {
  id: string;
  label: string;
  thumbnail: string;
  selected: boolean;
  maskConfig: PersonMaskConfig;
  observations: TrackedObservation[];
  intervals: TrackingInterval[];
  uncertainIntervals: TrackingInterval[];
  avgConfidence: number;
  status: "confident" | "review" | "manual";
}
