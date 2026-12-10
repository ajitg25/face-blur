/** Ways a selected face can be hidden. */
export type BlurEffect = "blur" | "pixelate" | "solid" | "emoji";

/** How one face is covered. Shared by the image and video editors. */
export interface MaskStyle {
  effect: BlurEffect;
  intensity: number;
  solidColor: string;
  emoji: string;
}

/** Per-face emoji size / position adjustments. */
export interface EmojiPlacement {
  /** Emoji size multiplier (1 = default). */
  emojiScale?: number;
  /** Emoji offset from the face center (units depend on the editor). */
  emojiOffset?: { x: number; y: number };
}

/** Supported export image formats. */
export type ExportFormat = "png" | "jpeg";

/** Zoom sizing behavior in the editor workspace. */
export type ZoomMode = "fit" | "custom";

/** Lifecycle of the on-device face detection pipeline. */
export type DetectionStatus = "idle" | "loading" | "detecting" | "ready" | "error";

/** Lifecycle of an image export. */
export type ExportStatus = "idle" | "exporting" | "success" | "error";

/** Metadata describing the image loaded into the editor. */
export interface ImageMetadata {
  /** Original file name, including its extension. */
  name: string;
  /** MIME type reported by the browser. */
  type: string;
  /** File size in bytes. */
  size: number;
  /** Intrinsic width in pixels. */
  width: number;
  /** Intrinsic height in pixels. */
  height: number;
}
