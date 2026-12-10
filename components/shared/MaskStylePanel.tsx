"use client";

import { Droplets, Grid2x2, Square, UserRound, Users } from "lucide-react";

import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MAX_EMOJI_SCALE, MIN_EMOJI_SCALE } from "@/lib/image-processing";
import { FACE_EMOJI_PRESETS, SOLID_COLOR_PRESETS } from "@/lib/mask-presets";
import { cn } from "@/lib/utils";
import type { BlurEffect, MaskStyle } from "@/types/editor";

export type StyleScope = "all" | "face";

interface MaskStylePanelProps {
  /** Style currently shown in the controls. */
  style: MaskStyle;
  onChange: (patch: Partial<MaskStyle>) => void;
  scope: StyleScope;
  onScopeChange: (scope: StyleScope) => void;
  /** Label of the face edited in "face" scope; null hides the switch. */
  focusedLabel: string | null;
  /** Per-face emoji size controls; shown for the focused face in emoji mode. */
  emojiPlacement?: {
    label: string;
    scale: number;
    adjusted: boolean;
    onScaleChange: (scale: number) => void;
    onReset: () => void;
  } | null;
  /** "photo" or "video": used in hint copy. */
  mediaNoun: string;
}

/** Effect style controls. Shared by image + video. */
export function MaskStylePanel({
  style,
  onChange,
  scope,
  onScopeChange,
  focusedLabel,
  emojiPlacement,
  mediaNoun,
}: MaskStylePanelProps) {
  const isSolid = style.effect === "solid";
  const isEmoji = style.effect === "emoji";
  const sliderLabel =
    style.effect === "pixelate"
      ? "Block size"
      : isEmoji
        ? "Emoji size"
        : "Blur strength";

  return (
    <div className="space-y-4 px-4 py-3.5">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-xs font-semibold tracking-wide text-foreground">
            Effect style
          </Label>

          {focusedLabel ? (
            <div className="flex shrink-0 items-center rounded-lg border border-border/80 bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => onScopeChange("all")}
                aria-pressed={scope === "all"}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
                  scope === "all"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Users className="size-3" />
                <span>All faces</span>
              </button>
              <button
                type="button"
                onClick={() => onScopeChange("face")}
                aria-pressed={scope === "face"}
                className={cn(
                  "inline-flex max-w-28 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
                  scope === "face"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <UserRound className="size-3 shrink-0" />
                <span className="truncate">{focusedLabel}</span>
              </button>
            </div>
          ) : null}
        </div>

        <Tabs
          value={style.effect}
          onValueChange={(value) => onChange({ effect: value as BlurEffect })}
          className="w-full"
        >
          <TabsList className="grid h-9 w-full grid-cols-4">
            <TabsTrigger value="emoji" className="gap-1 px-1.5 text-xs">
              <span aria-hidden className="text-sm leading-none">
                {style.emoji}
              </span>
              <span>Emoji</span>
            </TabsTrigger>
            <TabsTrigger value="blur" className="gap-1 px-1.5 text-xs">
              <Droplets className="size-3.5 shrink-0" />
              <span>Blur</span>
            </TabsTrigger>
            <TabsTrigger value="pixelate" className="gap-1 px-1.5 text-xs">
              <Grid2x2 className="size-3.5 shrink-0" />
              <span>Pixelate</span>
            </TabsTrigger>
            <TabsTrigger value="solid" className="gap-1 px-1.5 text-xs">
              <Square className="size-3.5 shrink-0" />
              <span>Solid</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {isEmoji ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium text-muted-foreground">
              Face emoji
            </Label>
            <span className="text-xs text-muted-foreground">
              {FACE_EMOJI_PRESETS.find((e) => e.value === style.emoji)?.label ??
                "Custom"}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            {FACE_EMOJI_PRESETS.map((preset) => {
              const active = style.emoji === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onChange({ emoji: preset.value })}
                  aria-label={`Use ${preset.label} emoji`}
                  aria-pressed={active}
                  title={preset.label}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-lg border text-lg leading-none transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active
                      ? "scale-[1.03] border-primary bg-primary/10 ring-2 ring-primary/20"
                      : "border-border bg-background hover:border-foreground/25 hover:bg-muted/50"
                  )}
                >
                  {preset.value}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {!isSolid ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium text-muted-foreground">
              {sliderLabel}
            </Label>
            <span className="font-mono text-xs font-medium text-foreground tabular-nums">
              {style.intensity}%
            </span>
          </div>
          <Slider
            min={5}
            max={100}
            step={1}
            value={[style.intensity]}
            onValueChange={(value) => {
              const next = Array.isArray(value) ? value[0] : value;
              if (typeof next === "number") onChange({ intensity: next });
            }}
            aria-label={sliderLabel}
          />
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium text-muted-foreground">
              Cover color
            </Label>
            <span className="font-mono text-[11px] text-muted-foreground uppercase">
              {style.solidColor}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {SOLID_COLOR_PRESETS.map((preset) => {
              const active =
                style.solidColor.toLowerCase() === preset.value.toLowerCase();
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onChange({ solidColor: preset.value })}
                  aria-label={`Solid color ${preset.label}`}
                  title={preset.label}
                  className={cn(
                    "size-7 rounded-lg border transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active
                      ? "scale-105 border-primary ring-2 ring-primary/25"
                      : "border-border hover:scale-105"
                  )}
                  style={{ backgroundColor: preset.value }}
                />
              );
            })}

            <label
              className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              title="Custom color"
            >
              <input
                type="color"
                value={style.solidColor}
                onChange={(event) => onChange({ solidColor: event.target.value })}
                className="size-4 cursor-pointer border-0 bg-transparent p-0"
                aria-label="Choose custom solid cover color"
              />
              <span>Custom</span>
            </label>
          </div>
        </div>
      )}

      {isEmoji && emojiPlacement ? (
        <div className="space-y-2.5 rounded-lg border border-primary/30 bg-primary/5 p-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-foreground">
              {emojiPlacement.label} emoji size
            </Label>
            <span className="font-mono text-xs font-medium text-foreground tabular-nums">
              {Math.round(emojiPlacement.scale * 100)}%
            </span>
          </div>
          <Slider
            min={Math.round(MIN_EMOJI_SCALE * 100)}
            max={Math.round(MAX_EMOJI_SCALE * 100)}
            step={1}
            value={[Math.round(emojiPlacement.scale * 100)]}
            onValueChange={(value) => {
              const next = Array.isArray(value) ? value[0] : value;
              if (typeof next === "number") emojiPlacement.onScaleChange(next / 100);
            }}
            aria-label={`${emojiPlacement.label} emoji size`}
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] leading-4 text-muted-foreground">
              Drag the emoji on the {mediaNoun} to move it. Pinch or Ctrl+scroll
              to resize.
            </p>
            {emojiPlacement.adjusted ? (
              <button
                type="button"
                onClick={emojiPlacement.onReset}
                className="shrink-0 rounded-md border border-border bg-background px-2 py-1 text-xs hover:bg-muted"
              >
                Reset
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
