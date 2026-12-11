"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";

import {
  DOT_GRID_STYLE,
  STICKERS,
  stickerClass,
} from "@/components/chat/ChatBackdrop";
import { cn } from "@/lib/utils";

/** Total time before navigating; the chat page renders the same stickers. */
const LAUNCH_MS = 700;
const EASE = [0.65, 0, 0.35, 1] as const;

interface Origin {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The homepage "puts on its mask": the page is wiped from the button
 * outward by the chat backdrop while the mask stickers burst out of the
 * button and land exactly where /chat draws them, then we navigate.
 */
function LaunchOverlay({ origin }: { origin: Origin }) {
  const radius = Math.hypot(
    Math.max(origin.x, origin.w - origin.x),
    Math.max(origin.y, origin.h - origin.y)
  );

  return (
    <div aria-hidden className="pointer-events-auto fixed inset-0 z-[100]">
      <motion.div
        className="absolute inset-0 bg-background"
        initial={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` }}
        animate={{ clipPath: `circle(${radius}px at ${origin.x}px ${origin.y}px)` }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <div className="absolute inset-0 text-foreground/[0.09]" style={DOT_GRID_STYLE} />
      </motion.div>

      {STICKERS.map((s, i) => {
        const fx = (parseFloat(s.left) / 100) * origin.w;
        const fy = (parseFloat(s.top) / 100) * origin.h;
        return (
          <span
            key={s.e}
            className="absolute"
            style={{ top: s.top, left: s.left }}
          >
            <motion.span
              className="relative block size-0"
              // Ends at identity, so the sticker sits exactly where
              // ChatBackdrop draws it on /chat.
              initial={{ x: origin.x - fx, y: origin.y - fy, scale: 0.2, rotate: -90 }}
              animate={{ x: 0, y: 0, scale: 1, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 22,
                delay: 0.05 + i * 0.018,
              }}
            >
              <span
                className={cn("absolute top-0 left-0", stickerClass(s))}
                style={{ rotate: `${s.r}deg` }}
              >
                {s.e}
              </span>
            </motion.span>
          </span>
        );
      })}
    </div>
  );
}

interface ChatLaunchButtonProps {
  className?: string;
  children: React.ReactNode;
}

export function ChatLaunchButton({ className, children }: ChatLaunchButtonProps) {
  const router = useRouter();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [origin, setOrigin] = useState<Origin | null>(null);

  const navTimerRef = useRef<number | null>(null);

  useEffect(() => {
    router.prefetch("/chat");
  }, [router]);

  // With cacheComponents, Next keeps the page we left alive (hidden) and
  // restores it with its state on Back. Effects are torn down when it is
  // hidden, so reset the launch here or the overlay would cover the page
  // when the person comes back.
  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
      }
      setOrigin(null);
    };
  }, []);

  const launch = () => {
    if (origin) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rect = buttonRef.current?.getBoundingClientRect();
    if (reduce || !rect) {
      router.push("/chat");
      return;
    }
    setOrigin({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      w: window.innerWidth,
      h: window.innerHeight,
    });
    navTimerRef.current = window.setTimeout(() => {
      navTimerRef.current = null;
      router.push("/chat");
    }, LAUNCH_MS);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={launch}
        className={cn(
          "inline-flex h-9.5 items-center gap-1.5 rounded-lg border-2 border-foreground/10 bg-[oklch(0.9_0.21_128)] px-3 text-[15px] font-semibold text-[oklch(0.24_0.05_135)] shadow-[0_2px_0_0] shadow-foreground/15 transition-transform outline-none hover:-rotate-2 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px",
          className
        )}
      >
        {children}
      </button>
      {origin && createPortal(<LaunchOverlay origin={origin} />, document.body)}
    </>
  );
}
