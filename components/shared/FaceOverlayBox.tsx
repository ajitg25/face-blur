"use client";

import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { Eye, EyeOff } from "lucide-react";

import {
  EMOJI_SCALE_STEP,
  EmojiAdjustButtons,
} from "@/components/shared/EmojiAdjustButtons";
import { cn } from "@/lib/utils";

/** Pixels a pointer must travel before a press becomes a drag. */
const DRAG_THRESHOLD = 5;

interface FaceOverlayBoxProps {
  /** Position/size in overlay (screen) pixels. */
  left: number;
  top: number;
  width: number;
  height: number;
  label: string;
  /** True when the face is covered. */
  hidden: boolean;
  /** Focused (being edited) or hovered. */
  highlighted: boolean;
  /** Tracking is unsure here (video). */
  uncertain?: boolean;
  /** Ignore pointer input (e.g. while drawing a new face). */
  disabled?: boolean;
  /** The emoji can be dragged/resized. */
  canAdjust: boolean;
  /** Emoji was moved or resized. */
  adjusted: boolean;
  emojiScale: number;
  /** Set by the gesture hook while a two-finger pinch is running. */
  pinchActiveRef: RefObject<boolean>;
  onFocus: () => void;
  onToggleHidden: () => void;
  onHover?: (hovering: boolean) => void;
  /** Called when a drag starts; the parent remembers the starting offset. */
  onDragStart: () => void;
  /** Screen-pixel distance moved since the drag started. */
  onDragMove: (dx: number, dy: number) => void;
  onEmojiScale: (scale: number) => void;
  onEmojiReset: () => void;
}

/**
 * Interactive box drawn over a face on the canvas. Shared by image + video.
 *
 * - Click a visible face to hide it; click a hidden face to focus it.
 * - Drag a hidden emoji face to move the emoji.
 * - Label shows hide/show toggle and emoji −/+/remove/reset buttons.
 */
export function FaceOverlayBox({
  left,
  top,
  width,
  height,
  label,
  hidden,
  highlighted,
  uncertain,
  disabled,
  canAdjust,
  adjusted,
  emojiScale,
  pinchActiveRef,
  onFocus,
  onToggleHidden,
  onHover,
  onDragStart,
  onDragMove,
  onEmojiScale,
  onEmojiReset,
}: FaceOverlayBoxProps) {
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canAdjust || pinchActiveRef.current) return;
    event.stopPropagation();
    onFocus();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    onDragStart();
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (pinchActiveRef.current) {
      dragRef.current = null;
      return;
    }
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    drag.moved = true;
    onDragMove(dx, dy);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    suppressClickRef.current = drag.moved;
    dragRef.current = null;
  };

  return (
    <button
      type="button"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        if (!hidden) onToggleHidden();
        onFocus();
      }}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      aria-label={
        canAdjust
          ? `${label}: drag to move emoji, pinch or Ctrl+scroll to resize`
          : `${label}, ${hidden ? "hidden" : "visible"}. Click to ${hidden ? "edit" : "hide"}.`
      }
      aria-pressed={hidden}
      style={{ left, top, width, height }}
      className={cn(
        "group absolute rounded-md transition-[border-color,box-shadow,background-color] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-sky-500",
        disabled ? "pointer-events-none" : "pointer-events-auto",
        canAdjust ? "cursor-move touch-none" : "cursor-pointer",
        uncertain
          ? "border-2 border-amber-400 bg-amber-400/10"
          : hidden
            ? "border-2 border-primary shadow-[0_0_0_1px_rgba(255,255,255,0.85)]"
            : "border-2 border-dashed border-white/90 bg-white/5 shadow-[0_0_0_1px_rgba(15,23,42,0.55)] hover:bg-white/15",
        highlighted && "z-10 border-sky-500 ring-4 ring-sky-400/40"
      )}
    >
      <span
        className={cn(
          "absolute -top-6 left-0 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap shadow-xs transition-opacity",
          uncertain
            ? "bg-amber-500 text-black"
            : hidden
              ? "bg-primary text-primary-foreground"
              : "bg-background/95 text-foreground ring-1 ring-border",
          highlighted ? "opacity-100" : "opacity-90 group-hover:opacity-100"
        )}
      >
        <span
          role="button"
          aria-label={hidden ? `Show ${label}` : `Hide ${label}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleHidden();
          }}
          className="inline-flex cursor-pointer"
        >
          {hidden ? <EyeOff className="size-2.5" /> : <Eye className="size-2.5" />}
        </span>
        <span>
          {label}
          {uncertain ? " · Review" : ""}
        </span>
        {canAdjust ? (
          <EmojiAdjustButtons
            adjusted={adjusted}
            onSmaller={() => {
              onFocus();
              onEmojiScale(emojiScale / EMOJI_SCALE_STEP);
            }}
            onLarger={() => {
              onFocus();
              onEmojiScale(emojiScale * EMOJI_SCALE_STEP);
            }}
            onRemove={() => {
              onEmojiReset();
              onToggleHidden();
            }}
            onReset={onEmojiReset}
          />
        ) : null}
      </span>
    </button>
  );
}
