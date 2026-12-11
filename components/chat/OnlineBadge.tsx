"use client";

import { useEffect } from "react";

import { startSitePresence, useOnlineCount } from "@/lib/chat/sitePresence";
import { cn } from "@/lib/utils";

/**
 * Added to the real count on purpose (product decision), so the badge
 * always reads at least this much. The shown number is NOT a pure
 * measurement: real open tabs + ONLINE_BASE.
 */
const ONLINE_BASE = 5;

/** Joins the site-wide online count. Mounted once in the root layout. */
export function SitePresence() {
  useEffect(() => {
    startSitePresence();
  }, []);
  return null;
}

/** "🟢 N online" pill: real open tabs (you included) + ONLINE_BASE. */
export function OnlineBadge({ className }: { className?: string }) {
  // Before the live count arrives, assume just this tab.
  const shown = (useOnlineCount() ?? 1) + ONLINE_BASE;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground tabular-nums",
        className
      )}
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
      </span>
      {shown} online
    </span>
  );
}
