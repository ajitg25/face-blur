"use client";

import type { ReactNode } from "react";
import { ClipboardCopy, Download, LoaderCircle, ShieldCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface ExportPanelProps<F extends string> {
  formats: readonly F[];
  format: F;
  onFormatChange: (format: F) => void;
  onDownload: () => void;
  /** Copies the masked PNG to the clipboard. Only the image editor passes this. */
  onCopy?: () => void;
  disabled: boolean;
  busy: boolean;
  /** 0–1 progress; when set while busy, shows a progress bar + cancel. */
  progress?: number | null;
  onCancel?: () => void;
  error?: string | null;
  /** Small text next to the title, e.g. dimensions. */
  info?: string;
  note: ReactNode;
}

/** Export section of the sidebar. Shared by image + video. */
export function ExportPanel<F extends string>({
  formats,
  format,
  onFormatChange,
  onDownload,
  onCopy,
  disabled,
  busy,
  progress,
  onCancel,
  error,
  info,
  note,
}: ExportPanelProps<F>) {
  const showProgress = busy && typeof progress === "number";

  return (
    <div className="shrink-0 space-y-3 bg-muted/20 px-4 py-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h3 className="font-heading text-xs font-semibold tracking-wide text-foreground">
            Export
          </h3>
          {info ? (
            <span className="font-mono text-[11px] text-muted-foreground">
              {info}
            </span>
          ) : null}
        </div>
        <div className="flex items-center rounded-lg border border-border/80 bg-muted/40 p-0.5">
          {formats.map((fmt) => (
            <button
              key={fmt}
              type="button"
              disabled={busy}
              onClick={() => onFormatChange(fmt)}
              aria-pressed={format === fmt}
              className={cn(
                "rounded-md px-2 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors",
                format === fmt
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {showProgress ? (
        <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="flex items-center gap-1.5">
              <LoaderCircle className="size-3.5 animate-spin text-primary" />
              Exporting…
            </span>
            <span className="font-mono text-muted-foreground">
              {Math.round((progress ?? 0) * 100)}%
            </span>
          </div>
          <Progress value={Math.round((progress ?? 0) * 100)} />
          {onCancel ? (
            <Button variant="outline" size="xs" className="w-full" onClick={onCancel}>
              Cancel export
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button
            className="flex-1 shadow-xs"
            onClick={onDownload}
            disabled={disabled || busy}
          >
            {busy ? (
              <LoaderCircle className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5" />
            )}
            <span>Download {format.toUpperCase()}</span>
          </Button>
          {onCopy ? (
            <Button
              variant="outline"
              onClick={onCopy}
              disabled={disabled || busy}
              aria-label="Copy masked PNG to clipboard"
              title="Copy masked PNG to clipboard"
            >
              {busy ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <ClipboardCopy className="size-3.5" />
              )}
              <span>Copy PNG</span>
            </Button>
          ) : null}
        </div>
      )}

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex items-start gap-1.5 text-[11px] leading-4 text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
        <span>{note}</span>
      </div>
    </div>
  );
}
