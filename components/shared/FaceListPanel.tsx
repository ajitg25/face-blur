"use client";

import type { ReactNode } from "react";
import {
  CheckCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  Plus,
  ScanFace,
  Trash2,
  UserRound,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

/** One face row, already mapped from the image or video store. */
export interface FaceListEntry {
  id: string;
  label: string;
  thumbnail: string;
  /** True when the face is covered in the export. */
  hidden: boolean;
  /** Short description of the face's style, e.g. "Emoji 😊". */
  styleLabel: string;
  /** Status chip next to the label (confidence, Manual, Review…). */
  badge?: ReactNode;
  /** Extra line content after the status text (e.g. a "Jump" link). */
  meta?: ReactNode;
  /** Shows a delete button. */
  removable?: boolean;
}

export interface DetectionFilterConfig {
  value: number;
  min: number;
  max: number;
  presets: readonly { label: string; value: number }[];
  onChange: (value: number) => void;
}

interface FaceListPanelProps {
  entries: FaceListEntry[];
  focusedId: string | null;
  hoveredId?: string | null;
  isDetecting: boolean;
  detectingTitle: string;
  detectingHint: string;
  /** "photo" or "video": used in hint copy. */
  mediaNoun: string;
  isAdding: boolean;
  onToggleAdd: () => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onToggleHidden: (id: string) => void;
  onFocus: (id: string) => void;
  onHover?: (id: string | null) => void;
  onRemove?: (id: string) => void;
  filter: DetectionFilterConfig;
}

/** Face list with detection summary and filter. Shared by image + video. */
export function FaceListPanel({
  entries,
  focusedId,
  hoveredId,
  isDetecting,
  detectingTitle,
  detectingHint,
  mediaNoun,
  isAdding,
  onToggleAdd,
  onSelectAll,
  onDeselectAll,
  onToggleHidden,
  onFocus,
  onHover,
  onRemove,
  filter,
}: FaceListPanelProps) {
  const totalCount = entries.length;
  const hiddenCount = entries.filter((e) => e.hidden).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              Detected faces
            </h2>
            <Badge variant="secondary" className="font-mono text-[11px]">
              {totalCount}
            </Badge>
          </div>

          <Button
            variant={isAdding ? "default" : "outline"}
            size="xs"
            onClick={onToggleAdd}
            aria-pressed={isAdding}
          >
            <Plus className="size-3.5" />
            <span>{isAdding ? "Drawing…" : "Add face"}</span>
          </Button>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {hiddenCount} of {totalCount} hidden
          </span>
          {isAdding ? (
            <span className="font-medium text-primary">
              Drag on {mediaNoun} to mark
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onSelectAll}
            disabled={totalCount === 0 || hiddenCount === totalCount}
            className="w-full"
          >
            <CheckCheck className="size-3.5" />
            Select all
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onDeselectAll}
            disabled={totalCount === 0 || hiddenCount === 0}
            className="w-full"
          >
            <XCircle className="size-3.5" />
            Deselect all
          </Button>
        </div>

        <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-foreground">Detection filter</span>
            <span className="font-mono text-muted-foreground">
              {Math.round(filter.value * 100)}% min confidence
            </span>
          </div>

          <Slider
            min={Math.round(filter.min * 100)}
            max={Math.round(filter.max * 100)}
            step={1}
            disabled={isDetecting}
            value={[Math.round(filter.value * 100)]}
            onValueChange={(val) => {
              const next = Array.isArray(val) ? val[0] : val;
              if (typeof next === "number") filter.onChange(next / 100);
            }}
            aria-label="Minimum detection confidence"
          />

          <div className="grid grid-cols-3 gap-1">
            {filter.presets.map((preset) => {
              const active = Math.abs(filter.value - preset.value) < 0.02;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isDetecting}
                  onClick={() => filter.onChange(preset.value)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                    active
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border/70 bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <ScrollArea className="min-h-[120px] flex-1 px-4 pb-3">
        {totalCount === 0 && isDetecting ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
            <LoaderCircle className="size-5 animate-spin text-primary" />
            <p className="text-xs font-medium text-foreground">{detectingTitle}</p>
            <p className="text-xs text-muted-foreground">{detectingHint}</p>
          </div>
        ) : totalCount === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/25 px-4 py-8 text-center">
            <ScanFace className="size-5 text-muted-foreground" />
            <p className="text-xs font-medium text-foreground">
              No faces found automatically
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              Click <strong>Add face</strong> above and drag over any face to
              mark it manually.
            </p>
          </div>
        ) : (
          <div className="space-y-2 py-0.5">
            {entries.map((entry) => (
              <FaceListItem
                key={entry.id}
                entry={entry}
                isFocused={focusedId === entry.id}
                isHovered={hoveredId === entry.id}
                onFocus={onFocus}
                onToggleHidden={onToggleHidden}
                onHover={onHover}
                onRemove={entry.removable ? onRemove : undefined}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

function FaceListItem({
  entry,
  isFocused,
  isHovered,
  onFocus,
  onToggleHidden,
  onHover,
  onRemove,
}: {
  entry: FaceListEntry;
  isFocused: boolean;
  isHovered: boolean;
  onFocus: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onHover?: (id: string | null) => void;
  onRemove?: (id: string) => void;
}) {
  const { id, label, thumbnail, hidden } = entry;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onFocus(id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onFocus(id);
        }
      }}
      onMouseEnter={() => onHover?.(id)}
      onMouseLeave={() => onHover?.(null)}
      aria-current={isFocused}
      className={cn(
        "group flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        hidden
          ? "border-primary/40 bg-primary/[0.03] shadow-2xs dark:bg-primary/[0.08]"
          : "border-border bg-background hover:border-foreground/20 hover:bg-muted/40",
        (isFocused || isHovered) && "border-sky-500 ring-2 ring-sky-400/30"
      )}
    >
      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
        {thumbnail ? (
          // Data URL cropped locally on a canvas; next/image is unnecessary here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnail}
            alt={label}
            className={cn(
              "size-full object-cover transition-all",
              hidden ? "opacity-100" : "opacity-75 grayscale-[25%]"
            )}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <UserRound className="size-4" />
          </div>
        )}
        <span
          className={cn(
            "absolute right-1 bottom-1 flex size-4 items-center justify-center rounded-full shadow-xs",
            hidden
              ? "bg-primary text-primary-foreground"
              : "bg-background/90 text-muted-foreground"
          )}
        >
          {hidden ? <EyeOff className="size-2.5" /> : <Eye className="size-2.5" />}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {label}
          </span>
          {entry.badge}
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span>{hidden ? entry.styleLabel : "Kept visible"}</span>
          {entry.meta}
        </p>
      </div>

      {onRemove ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onRemove(id);
          }}
          aria-label={`Remove ${label}`}
          title={`Remove ${label}`}
          className="rounded-md p-1 text-muted-foreground opacity-70 transition-colors hover:bg-destructive/10 hover:text-destructive hover:opacity-100"
        >
          <Trash2 className="size-3.5" />
        </button>
      ) : null}

      <Checkbox
        checked={hidden}
        onClick={(event) => event.stopPropagation()}
        onCheckedChange={() => onToggleHidden(id)}
        aria-label={`Hide ${label}`}
      />
    </div>
  );
}
