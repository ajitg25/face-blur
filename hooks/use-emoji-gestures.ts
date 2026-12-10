"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/** An emoji the user can resize, in coordinates relative to `coordsRef`. */
export interface EmojiTarget {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  scale: number;
}

interface EmojiGestureOptions {
  /** Element that receives wheel/touch events. */
  listenRef: RefObject<HTMLElement | null>;
  /** Element whose top-left is the origin of `getTargets` coordinates. */
  coordsRef: RefObject<HTMLElement | null>;
  /** False while gestures should be ignored (drawing, before view…). */
  enabled: boolean;
  /** Adjustable emojis right now. */
  getTargets: () => EmojiTarget[];
  setScale: (id: string, scale: number) => void;
  /** Ctrl/Cmd + wheel that missed every emoji (e.g. zoom the image). */
  onWheelMiss?: (event: WheelEvent) => void;
  /** Pinch that started off any emoji; return a handler for the ratio. */
  onPinchMiss?: () => ((ratio: number) => void) | null;
  /** Re-attach listeners when this changes (e.g. when the media loads). */
  attachKey?: unknown;
}

const WHEEL_STEP = 1.08;
/** Emojis are easier to hit with some padding around them. */
const HIT_PAD = 0.2;

function hitTest(targets: EmojiTarget[], x: number, y: number) {
  return (
    targets.find((t) => {
      const padX = t.width * HIT_PAD;
      const padY = t.height * HIT_PAD;
      return (
        x >= t.left - padX &&
        x <= t.left + t.width + padX &&
        y >= t.top - padY &&
        y <= t.top + t.height + padY
      );
    }) ?? null
  );
}

/**
 * Ctrl/Cmd + wheel and two-finger pinch over an emoji resize it.
 * Shared by the image and video editors.
 *
 * Returns a ref that is true while a pinch is running, so drags can stop.
 */
export function useEmojiGestures(options: EmojiGestureOptions) {
  const pinchActiveRef = useRef(false);
  const optsRef = useRef(options);
  useEffect(() => {
    optsRef.current = options;
  });

  const { listenRef, coordsRef, attachKey } = options;

  useEffect(() => {
    const listen = listenRef.current;
    if (!listen) return;

    const toLocal = (clientX: number, clientY: number) => {
      const rect = (coordsRef.current ?? listen).getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const opts = optsRef.current;
      const { x, y } = toLocal(event.clientX, event.clientY);
      const hit = opts.enabled ? hitTest(opts.getTargets(), x, y) : null;
      if (hit) {
        event.preventDefault();
        const factor = event.deltaY < 0 ? WHEEL_STEP : 1 / WHEEL_STEP;
        opts.setScale(hit.id, hit.scale * factor);
        return;
      }
      opts.onWheelMiss?.(event);
    };

    let pinch: { startDist: number; apply: (ratio: number) => void } | null =
      null;
    const dist = (t: TouchList) =>
      Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) {
        pinch = null;
        pinchActiveRef.current = false;
        return;
      }
      const opts = optsRef.current;
      const { x, y } = toLocal(
        (event.touches[0].clientX + event.touches[1].clientX) / 2,
        (event.touches[0].clientY + event.touches[1].clientY) / 2
      );
      const hit = opts.enabled ? hitTest(opts.getTargets(), x, y) : null;
      const apply = hit
        ? (ratio: number) => optsRef.current.setScale(hit.id, hit.scale * ratio)
        : (opts.onPinchMiss?.() ?? null);
      if (!apply) return;
      pinchActiveRef.current = true;
      pinch = { startDist: Math.max(1, dist(event.touches)), apply };
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2) return;
      event.preventDefault();
      pinch.apply(dist(event.touches) / pinch.startDist);
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) {
        pinch = null;
        pinchActiveRef.current = false;
      }
    };

    listen.addEventListener("wheel", onWheel, { passive: false });
    listen.addEventListener("touchstart", onTouchStart, { passive: true });
    listen.addEventListener("touchmove", onTouchMove, { passive: false });
    listen.addEventListener("touchend", onTouchEnd);
    listen.addEventListener("touchcancel", onTouchEnd);
    return () => {
      listen.removeEventListener("wheel", onWheel);
      listen.removeEventListener("touchstart", onTouchStart);
      listen.removeEventListener("touchmove", onTouchMove);
      listen.removeEventListener("touchend", onTouchEnd);
      listen.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [listenRef, coordsRef, attachKey]);

  return pinchActiveRef;
}
