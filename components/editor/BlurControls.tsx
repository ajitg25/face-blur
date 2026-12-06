"use client";

import { Droplets, Grid2x2, Square } from "lucide-react";

import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FACE_EMOJI_PRESETS, SOLID_COLOR_PRESETS } from "@/lib/mask-presets";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";
import type { BlurEffect } from "@/types/editor";

export function BlurControls() {
  const effectType = useEditorStore((s) => s.effectType);
  const blurIntensity = useEditorStore((s) => s.blurIntensity);
  const solidColor = useEditorStore((s) => s.solidColor);
  const faceEmoji = useEditorStore((s) => s.faceEmoji);

  const setEffectType = useEditorStore((s) => s.setEffectType);
  const setBlurIntensity = useEditorStore((s) => s.setBlurIntensity);
  const setSolidColor = useEditorStore((s) => s.setSolidColor);
  const setFaceEmoji = useEditorStore((s) => s.setFaceEmoji);
  const emojiTargetId = useEditorStore((s) => s.emojiTargetId);
  const detectedFaces = useEditorStore((s) => s.detectedFaces);
  const setFaceEmojiScale = useEditorStore((s) => s.setFaceEmojiScale);
  const resetFaceEmoji = useEditorStore((s) => s.resetFaceEmoji);
  const setEmojiTarget = useEditorStore((s) => s.setEmojiTarget);

  const targetIndex = detectedFaces.findIndex((f) => f.id === emojiTargetId);
  const targetFace = targetIndex >= 0 ? detectedFaces[targetIndex] : null;

  const isSolid = effectType === "solid";
  const isEmoji = effectType === "emoji";

  const sliderLabel =
    effectType === "pixelate"
      ? "Block size"
      : isEmoji
        ? "All emojis size"
        : "Blur strength";

  return (
    <div className="space-y-4 px-4 py-3.5">
      <div className="space-y-2">
        <Label className="text-xs font-semibold tracking-wide text-foreground">
          Effect style
        </Label>

        <Tabs
          value={effectType}
          onValueChange={(value) => setEffectType(value as BlurEffect)}
          className="w-full"
        >
          <TabsList className="grid h-9 w-full grid-cols-4">
            <TabsTrigger value="emoji" className="gap-1 px-1.5 text-xs">
              <span aria-hidden className="text-sm leading-none">
                {faceEmoji}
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
              {FACE_EMOJI_PRESETS.find((e) => e.value === faceEmoji)?.label ??
                "Custom"}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            {FACE_EMOJI_PRESETS.map((preset) => {
              const active = faceEmoji === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setFaceEmoji(preset.value)}
                  aria-label={`Use ${preset.label} emoji`}
                  aria-pressed={active}
                  title={preset.label}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-lg border text-lg leading-none transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20 scale-[1.03]"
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

      {isEmoji && targetFace ? (
        <div className="space-y-2.5 rounded-lg border border-primary/30 bg-primary/5 p-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-foreground">
              Face {targetIndex + 1} emoji size
            </Label>
            <span className="font-mono text-xs font-medium text-foreground tabular-nums">
              {Math.round((targetFace.emojiScale ?? 1) * 100)}%
            </span>
          </div>
          <Slider
            min={40}
            max={400}
            step={1}
            value={[Math.round((targetFace.emojiScale ?? 1) * 100)]}
            onValueChange={(value) => {
              const next = Array.isArray(value) ? value[0] : value;
              if (typeof next === "number") {
                setFaceEmojiScale(targetFace.id, next / 100);
              }
            }}
            aria-label={`Face ${targetIndex + 1} emoji size`}
          />
          <div className="flex gap-2 text-xs">
            <button
              type="button"
              onClick={() => resetFaceEmoji(targetFace.id)}
              className="rounded-md border border-border bg-background px-2 py-1 hover:bg-muted"
            >
              Reset this emoji
            </button>
            <button
              type="button"
              onClick={() => setEmojiTarget(null)}
              className="rounded-md border border-border bg-background px-2 py-1 hover:bg-muted"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}

      {!isSolid ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="blur-intensity-slider"
              className="text-xs font-medium text-muted-foreground"
            >
              {sliderLabel}
            </Label>
            <span className="font-mono text-xs font-medium text-foreground tabular-nums">
              {blurIntensity}%
            </span>
          </div>

          <Slider
            id="blur-intensity-slider"
            min={5}
            max={100}
            step={1}
            value={[blurIntensity]}
            onValueChange={(value) => {
              const next = Array.isArray(value) ? value[0] : value;
              if (typeof next === "number") {
                setBlurIntensity(next);
              }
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
            <span className="font-mono text-[11px] uppercase text-muted-foreground">
              {solidColor}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {SOLID_COLOR_PRESETS.map((preset) => {
              const active =
                solidColor.toLowerCase() === preset.value.toLowerCase();
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setSolidColor(preset.value)}
                  aria-label={`Solid color ${preset.label}`}
                  title={preset.label}
                  className={cn(
                    "size-7 rounded-lg border transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active
                      ? "border-primary ring-2 ring-primary/25 scale-105"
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
                value={solidColor}
                onChange={(event) => setSolidColor(event.target.value)}
                className="size-4 cursor-pointer border-0 bg-transparent p-0"
                aria-label="Choose custom solid cover color"
              />
              <span>Custom</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
