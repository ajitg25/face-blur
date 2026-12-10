import type { MaskStyle } from "@/types/editor";

/** A rectangular region of an image, expressed in source-image pixels. */
export interface FaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A face returned by the on-device detector, ready for selection and processing. */
export interface DetectedFace {
  /** Stable identifier used for selection and highlight state. */
  id: string;
  /** Bounding box in source-image pixels. */
  box: FaceBox;
  /** Detector confidence between 0 and 1. */
  confidence: number;
  /** Square padded crop of the face, encoded as a data URL. */
  thumbnail: string;
  /** True when the face box was drawn manually by the user. */
  isManual?: boolean;
  /** User-adjusted emoji size multiplier (1 = default). */
  emojiScale?: number;
  /** User-adjusted emoji offset from the face center, in source pixels. */
  emojiOffset?: { x: number; y: number };
  /** Style overrides for this face only (unset keys use the all-faces style). */
  style?: Partial<MaskStyle>;
}

/** The subset of a face consumed by the image-processing pipeline. */
export interface FaceRegion {
  id: string;
  box: FaceBox;
  emojiScale?: number;
  emojiOffset?: { x: number; y: number };
  style?: Partial<MaskStyle>;
}
