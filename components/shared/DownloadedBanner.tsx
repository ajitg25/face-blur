"use client";

import { Plus, X } from "lucide-react";

/** "Downloaded ✓ · Edit new …" pill shown after export. Shared by image + video. */
export function DownloadedBanner({
  newLabel,
  onNew,
  onDismiss,
}: {
  newLabel: string;
  onNew: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-background/95 py-1 pr-1.5 pl-3.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm">
      <span>Downloaded ✓</span>
      <button
        type="button"
        onClick={onNew}
        className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90"
      >
        <Plus className="size-3" />
        {newLabel}
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="inline-flex rounded-full p-1 text-muted-foreground hover:bg-muted"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}
