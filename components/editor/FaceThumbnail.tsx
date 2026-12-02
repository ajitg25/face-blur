"use client";

import { Eye, EyeOff, Trash2 } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { DetectedFace } from "@/types/face";

interface FaceThumbnailProps {
  face: DetectedFace;
  index: number;
  isSelected: boolean;
  isActive: boolean;
  onToggle: (faceId: string) => void;
  onRemove?: (faceId: string) => void;
  onHoverChange: (faceId: string | null) => void;
}

export function FaceThumbnail({
  face,
  index,
  isSelected,
  isActive,
  onToggle,
  onRemove,
  onHoverChange,
}: FaceThumbnailProps) {
  const confidencePercent = Math.round(face.confidence * 100);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onToggle(face.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onToggle(face.id);
        }
      }}
      onMouseEnter={() => onHoverChange(face.id)}
      onMouseLeave={() => onHoverChange(null)}
      aria-pressed={isSelected}
      className={cn(
        "group flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isSelected
          ? "border-primary/40 bg-primary/[0.03] dark:bg-primary/[0.08] shadow-2xs"
          : "border-border bg-background hover:border-foreground/20 hover:bg-muted/40",
        isActive && "border-sky-500 ring-2 ring-sky-400/30"
      )}
    >
      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
        {face.thumbnail ? (
          // Data URL cropped locally on an HTML canvas; next/image is unnecessary here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={face.thumbnail}
            alt={`Detected face ${index + 1}`}
            className={cn(
              "size-full object-cover transition-all",
              isSelected ? "opacity-100" : "opacity-75 grayscale-[25%]"
            )}
          />
        ) : null}
        <span
          className={cn(
            "absolute right-1 bottom-1 flex size-4 items-center justify-center rounded-full shadow-xs",
            isSelected
              ? "bg-primary text-primary-foreground"
              : "bg-background/90 text-muted-foreground"
          )}
        >
          {isSelected ? (
            <EyeOff className="size-2.5" />
          ) : (
            <Eye className="size-2.5" />
          )}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">
            Face {index + 1}
          </span>
          {face.isManual ? (
            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
              Manual
            </span>
          ) : confidencePercent > 0 ? (
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {confidencePercent}%
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {isSelected ? "Hidden in export" : "Kept visible"}
        </p>
      </div>

      {onRemove ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onRemove(face.id);
          }}
          aria-label={`Remove manual Face ${index + 1}`}
          title="Remove manual face"
          className="rounded-md p-1 text-muted-foreground opacity-70 transition-colors hover:bg-destructive/10 hover:text-destructive hover:opacity-100"
        >
          <Trash2 className="size-3.5" />
        </button>
      ) : null}

      <Checkbox
        checked={isSelected}
        onClick={(event) => event.stopPropagation()}
        onCheckedChange={() => onToggle(face.id)}
        aria-label={`Hide Face ${index + 1}`}
      />
    </div>
  );
}
