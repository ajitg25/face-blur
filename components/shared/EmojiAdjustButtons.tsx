"use client";

import { Minus, Plus, RotateCcw, X } from "lucide-react";
import type { ReactNode } from "react";

/** Step used by the − / + buttons on a face's emoji. */
export const EMOJI_SCALE_STEP = 1.15;

interface EmojiAdjustButtonsProps {
  /** Whether the emoji was moved or resized (shows the reset button). */
  adjusted: boolean;
  onSmaller: () => void;
  onLarger: () => void;
  onRemove: () => void;
  onReset: () => void;
}

function IconButton({
  label,
  title,
  onActivate,
  children,
}: {
  label: string;
  title?: string;
  onActivate: () => void;
  children: ReactNode;
}) {
  return (
    <span
      role="button"
      aria-label={label}
      title={title ?? label}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onActivate();
      }}
      className="inline-flex size-4 cursor-pointer items-center justify-center rounded bg-white/25 hover:bg-white/40"
    >
      {children}
    </span>
  );
}

/**
 * Small inline controls shown on a face label when its emoji can be
 * adjusted. Shared by the image and video editors.
 *
 * Rendered as spans (not buttons) because they sit inside the face's
 * overlay button.
 */
export function EmojiAdjustButtons({
  adjusted,
  onSmaller,
  onLarger,
  onRemove,
  onReset,
}: EmojiAdjustButtonsProps) {
  return (
    <>
      <span className="ml-0.5" />
      <IconButton label="Smaller emoji" onActivate={onSmaller}>
        <Minus className="size-2.5" />
      </IconButton>
      <IconButton label="Larger emoji" onActivate={onLarger}>
        <Plus className="size-2.5" />
      </IconButton>
      <IconButton
        label="Remove emoji from this face"
        title="Remove emoji (face stays visible)"
        onActivate={onRemove}
      >
        <X className="size-2.5" />
      </IconButton>
      {adjusted ? (
        <IconButton
          label="Reset emoji position and size"
          onActivate={onReset}
        >
          <RotateCcw className="size-2.5" />
        </IconButton>
      ) : null}
    </>
  );
}
