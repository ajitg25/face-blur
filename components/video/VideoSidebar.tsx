"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Download,
  LoaderCircle,
  Merge,
  PlusSquare,
  ScanFace,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FACE_EMOJI_PRESETS,
  SOLID_COLOR_PRESETS,
} from "@/lib/mask-presets";
import { formatDuration } from "@/lib/video-utils";
import { cn } from "@/lib/utils";
import { useVideoStore } from "@/store/video-store";
import type { BlurEffect } from "@/types/editor";
import type {
  PersonMaskConfig,
  TrackedPerson,
  VideoExportFormat,
} from "@/types/video";

function describePersonMask(person: TrackedPerson): string {
  const { effect, emoji, intensity } = person.maskConfig;
  if (effect === "emoji") return `Emoji ${emoji}`;
  if (effect === "blur") return `Blur ${intensity}%`;
  if (effect === "pixelate") return `Pixel ${intensity}%`;
  return "Solid cover";
}

export function VideoSidebar() {
  const metadata = useVideoStore((s) => s.metadata);
  const people = useVideoStore((s) => s.people);
  const activePersonId = useVideoStore((s) => s.activePersonId);
  const detectionStatus = useVideoStore((s) => s.detectionStatus);
  const minFaceConfidence = useVideoStore((s) => s.minFaceConfidence);
  const currentTime = useVideoStore((s) => s.currentTime);
  const manualMode = useVideoStore((s) => s.manualMode);
  const exportStatus = useVideoStore((s) => s.exportStatus);
  const exportProgress = useVideoStore((s) => s.exportProgress);
  const exportFormat = useVideoStore((s) => s.exportFormat);
  const exportError = useVideoStore((s) => s.exportError);

  const setActivePerson = useVideoStore((s) => s.setActivePerson);
  const togglePerson = useVideoStore((s) => s.togglePerson);
  const selectAllPeople = useVideoStore((s) => s.selectAllPeople);
  const deselectAllPeople = useVideoStore((s) => s.deselectAllPeople);
  const setMinFaceConfidence = useVideoStore((s) => s.setMinFaceConfidence);
  const updatePersonMask = useVideoStore((s) => s.updatePersonMask);
  const updateAllPeopleMask = useVideoStore((s) => s.updateAllPeopleMask);
  const setManualMode = useVideoStore((s) => s.setManualMode);
  const setCurrentTime = useVideoStore((s) => s.setCurrentTime);
  const setIsPlaying = useVideoStore((s) => s.setIsPlaying);
  const removeObservationNear = useVideoStore((s) => s.removeObservationNear);
  const mergePersons = useVideoStore((s) => s.mergePersons);
  const removePerson = useVideoStore((s) => s.removePerson);
  const setExportFormat = useVideoStore((s) => s.setExportFormat);
  const startExport = useVideoStore((s) => s.startExport);
  const cancelExport = useVideoStore((s) => s.cancelExport);

  const [maskScope, setMaskScope] = useState<"all" | "person">("all");

  const activePerson =
    people.find((p) => p.id === activePersonId) ?? people[0] ?? null;

  const applyStylePatch = (patch: Partial<PersonMaskConfig>) => {
    if (maskScope === "all" || !activePerson) {
      updateAllPeopleMask(patch);
    } else {
      updatePersonMask(activePerson.id, patch);
    }
  };

  const selectedCount = people.filter((p) => p.selected).length;
  const isDetecting =
    detectionStatus === "extracting" ||
    detectionStatus === "detecting" ||
    detectionStatus === "tracking";

  const jumpToPerson = (person: TrackedPerson) => {
    setIsPlaying(false);
    setActivePerson(person.id);
    const reviewTarget = person.uncertainIntervals[0]?.start;
    const firstTarget = person.intervals[0]?.start;
    const nextTime = reviewTarget ?? firstTarget;
    if (typeof nextTime === "number") {
      setCurrentTime(nextTime);
    }
  };

  const handleExport = async () => {
    if (!metadata || exportStatus === "exporting") return;
    await startExport(exportFormat);
  };

  return (
    <aside
      aria-label="Video people and masking controls"
      className="flex h-full w-full flex-col overflow-y-auto bg-card"
    >
      {/* 1. Detected People List */}
      <div className="flex min-h-0 flex-1 flex-col p-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Detected People
            </h2>
            <p className="text-xs text-muted-foreground">
              {isDetecting
                ? "Analyzing frames..."
                : `${people.length} detected · ${selectedCount} masked`}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="xs"
              onClick={selectAllPeople}
              disabled={people.length === 0 || selectedCount === people.length}
            >
              All
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={deselectAllPeople}
              disabled={selectedCount === 0}
            >
              None
            </Button>
            <Button
              variant={manualMode === "new-person" ? "default" : "outline"}
              size="xs"
              onClick={() =>
                setManualMode(
                  manualMode === "new-person" ? "off" : "new-person"
                )
              }
              title="Draw a box manually to add a missed person"
            >
              <PlusSquare className="size-3" />
              <span>Add</span>
            </Button>
          </div>
        </div>

        {/* Instant false-positive sensitivity filter */}
        <div className="mt-3 space-y-2 rounded-xl border border-border/70 bg-muted/25 p-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-foreground">
              Detection filter
            </span>
            <span className="font-mono text-muted-foreground">
              {Math.round(minFaceConfidence * 100)}% min confidence
            </span>
          </div>

          <Slider
            min={45}
            max={88}
            step={1}
            disabled={isDetecting}
            value={[Math.round(minFaceConfidence * 100)]}
            onValueChange={(val) => {
              const next = Array.isArray(val) ? val[0] : val;
              if (typeof next === "number") {
                setMinFaceConfidence(next / 100);
              }
            }}
          />

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { label: "Sensitive", value: 0.48 },
                { label: "Balanced", value: 0.62 },
                { label: "Strict", value: 0.75 },
              ] as const
            ).map((preset) => {
              const active = Math.abs(minFaceConfidence - preset.value) < 0.02;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isDetecting}
                  onClick={() => setMinFaceConfidence(preset.value)}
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

        <ScrollArea className="mt-3 min-h-[120px] flex-1 pr-2">
          {people.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-4 py-6 text-center">
              {isDetecting ? (
                <>
                  <LoaderCircle className="size-5 animate-spin text-primary" />
                  <p className="mt-2 text-xs font-medium text-foreground">
                    Scanning frames for faces
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Detected individuals will appear here automatically.
                  </p>
                </>
              ) : (
                <>
                  <ScanFace className="size-5 text-muted-foreground" />
                  <p className="mt-2 text-xs font-medium text-foreground">
                    No faces detected yet
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Click Add to draw a manual face box on any frame.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {people.map((person) => {
                const isActive = activePerson?.id === person.id;
                const uncertainCount = person.uncertainIntervals.length;
                const firstInterval = person.intervals[0];

                return (
                  <div
                    key={person.id}
                    onClick={() => setActivePerson(person.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActivePerson(person.id);
                      }
                    }}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "border-primary/60 bg-primary/8"
                        : "border-border/80 bg-background/60 hover:border-border hover:bg-muted/40"
                    )}
                  >
                    {/* Thumbnail */}
                    <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                      {person.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={person.thumbnail}
                          alt={person.label}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <UserRound className="size-4" />
                        </div>
                      )}
                    </div>

                    {/* Label + status */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-foreground">
                          {person.label}
                        </span>
                        {person.status === "review" ? (
                          <Badge
                            variant="outline"
                            className="h-4 border-amber-500/40 bg-amber-500/10 px-1 text-[10px] text-amber-600 dark:text-amber-400"
                          >
                            <AlertTriangle className="mr-0.5 size-2.5" />
                            Review ({uncertainCount})
                          </Badge>
                        ) : person.status === "manual" ? (
                          <Badge
                            variant="secondary"
                            className="h-4 px-1 text-[10px]"
                          >
                            Manual
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="h-4 border-emerald-500/30 bg-emerald-500/10 px-1 text-[10px] text-emerald-600 dark:text-emerald-400"
                          >
                            <CheckCircle2 className="mr-0.5 size-2.5" />
                            Tracked
                          </Badge>
                        )}
                      </div>

                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{describePersonMask(person)}</span>
                        {firstInterval ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              jumpToPerson(person);
                            }}
                            className="underline-offset-2 hover:text-foreground hover:underline"
                          >
                            Jump {formatDuration(firstInterval.start)}
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {/* Enable/Disable Switch */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex shrink-0 items-center"
                    >
                      <Switch
                        size="sm"
                        checked={person.selected}
                        onCheckedChange={() => togglePerson(person.id)}
                        aria-label={`Toggle mask for ${person.label}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      <Separator />

      {/* 2. Global / Per-person Mask Configuration */}
      <div className="shrink-0 space-y-3.5 p-4">
        {activePerson ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Mask style
                </h3>
              </div>

              {people.length > 1 ? (
                <div className="flex shrink-0 items-center rounded-lg border border-border/80 bg-muted/40 p-0.5">
                  <button
                    type="button"
                    onClick={() => setMaskScope("all")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
                      maskScope === "all"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Users className="size-3" />
                    <span>All people</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaskScope("person")}
                    className={cn(
                      "inline-flex max-w-28 items-center gap-1 truncate rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
                      maskScope === "person"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <UserRound className="size-3 shrink-0" />
                    <span className="truncate">{activePerson.label}</span>
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-muted-foreground">
                  {activePerson.label}
                </span>
              )}
            </div>

            <Tabs
              value={activePerson.maskConfig.effect}
              onValueChange={(val) =>
                applyStylePatch({ effect: val as BlurEffect })
              }
            >
              <TabsList className="grid w-full grid-cols-4">
                {(
                  [
                    { value: "emoji", label: "Emoji" },
                    { value: "blur", label: "Blur" },
                    { value: "pixelate", label: "Pixel" },
                    { value: "solid", label: "Solid" },
                  ] as const
                ).map((item) => (
                  <TabsTrigger
                    key={item.value}
                    value={item.value}
                    onClick={() => {
                      if (maskScope === "all") {
                        applyStylePatch({ effect: item.value });
                      }
                    }}
                  >
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            {activePerson.maskConfig.effect === "blur" ||
            activePerson.maskConfig.effect === "pixelate" ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <Label className="text-xs text-muted-foreground">
                    {activePerson.maskConfig.effect === "blur"
                      ? "Blur strength"
                      : "Pixel size"}
                  </Label>
                  <span className="font-mono text-xs font-medium text-foreground">
                    {activePerson.maskConfig.intensity}%
                  </span>
                </div>
                <Slider
                  min={10}
                  max={100}
                  step={1}
                  value={[activePerson.maskConfig.intensity]}
                  onValueChange={(val) => {
                    const next = Array.isArray(val) ? val[0] : val;
                    if (typeof next === "number") {
                      applyStylePatch({ intensity: next });
                    }
                  }}
                />
              </div>
            ) : null}

            {activePerson.maskConfig.effect === "emoji" ? (
              <div className="grid grid-cols-6 gap-1.5">
                {FACE_EMOJI_PRESETS.map((preset) => {
                  const selected =
                    activePerson.maskConfig.emoji === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => applyStylePatch({ emoji: preset.value })}
                      title={preset.label}
                      className={cn(
                        "flex h-9 items-center justify-center rounded-lg border text-lg transition-all",
                        selected
                          ? "border-primary bg-primary/12 shadow-xs"
                          : "border-border/70 bg-background hover:bg-muted"
                      )}
                    >
                      {preset.value}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {activePerson.maskConfig.effect === "solid" ? (
              <div className="flex flex-wrap items-center gap-2">
                {SOLID_COLOR_PRESETS.map((preset) => {
                  const selected =
                    activePerson.maskConfig.solidColor.toLowerCase() ===
                    preset.value.toLowerCase();
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        applyStylePatch({ solidColor: preset.value })
                      }
                      title={preset.label}
                      style={{ backgroundColor: preset.value }}
                      className={cn(
                        "size-7 rounded-full border transition-transform",
                        selected
                          ? "scale-110 border-primary ring-2 ring-primary/40"
                          : "border-border hover:scale-105"
                      )}
                      aria-label={preset.label}
                    />
                  );
                })}
                <label className="relative flex size-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-[10px] font-medium">
                  <input
                    type="color"
                    value={activePerson.maskConfig.solidColor}
                    onChange={(e) =>
                      applyStylePatch({ solidColor: e.target.value })
                    }
                    className="absolute inset-0 cursor-pointer opacity-0"
                    aria-label="Custom solid mask color"
                  />
                  +
                </label>
              </div>
            ) : null}

            {/* Tracking review & manual correction controls */}
            <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-2.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Fix tracking</span>
                <span className="font-mono">
                  at {formatDuration(currentTime)}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Button
                  variant={manualMode === "fix-active" ? "default" : "outline"}
                  size="xs"
                  onClick={() =>
                    setManualMode(
                      manualMode === "fix-active" ? "off" : "fix-active"
                    )
                  }
                >
                  <Crosshair className="size-3" />
                  <span>Fix box here</span>
                </Button>

                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    removeObservationNear(activePerson.id, currentTime);
                    toast.info(
                      `Removed ${activePerson.label} detection near ${formatDuration(currentTime)}.`
                    );
                  }}
                >
                  <X className="size-3" />
                  <span>Remove here</span>
                </Button>

                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    removePerson(activePerson.id);
                    toast.info(`Removed ${activePerson.label}.`);
                  }}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>

              {people.length > 1 ? (
                <div className="flex items-center gap-2 pt-0.5">
                  <Merge className="size-3 shrink-0 text-muted-foreground" />
                  <select
                    aria-label={`Merge ${activePerson.label} into another person`}
                    defaultValue=""
                    onChange={(e) => {
                      const targetId = e.target.value;
                      e.target.value = "";
                      if (!targetId) return;
                      const target = people.find((p) => p.id === targetId);
                      mergePersons(activePerson.id, targetId);
                      toast.success(
                        `Merged ${activePerson.label} into ${target?.label ?? "target person"}.`
                      );
                    }}
                    className="h-7 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="" disabled>
                      Merge {activePerson.label} into...
                    </option>
                    {people
                      .filter((p) => p.id !== activePerson.id)
                      .map((other) => (
                        <option key={other.id} value={other.id}>
                          {other.label}
                        </option>
                      ))}
                  </select>
                </div>
              ) : null}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            Select a detected person above or draw a manual box to customize
            their mask effect.
          </p>
        )}
      </div>

      <Separator />

      {/* 3. Local Video Export */}
      <div className="shrink-0 space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Export Video
          </span>
          <div className="flex items-center rounded-lg border border-border/80 bg-muted/40 p-0.5">
            {(["mp4", "webm"] as VideoExportFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                disabled={exportStatus === "exporting"}
                onClick={() => setExportFormat(fmt)}
                className={cn(
                  "rounded-md px-2 py-0.5 font-mono text-[11px] font-medium uppercase transition-colors",
                  exportFormat === fmt
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        {exportStatus === "exporting" ? (
          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="flex items-center gap-1.5">
                <LoaderCircle className="size-3.5 animate-spin text-primary" />
                Encoding masked video...
              </span>
              <span className="font-mono text-muted-foreground">
                {Math.round(exportProgress * 100)}%
              </span>
            </div>
            <Progress value={Math.round(exportProgress * 100)} />
            <Button
              variant="outline"
              size="xs"
              className="w-full"
              onClick={cancelExport}
            >
              Cancel export
            </Button>
          </div>
        ) : (
          <Button
            className="w-full"
            onClick={() => void handleExport()}
            disabled={!metadata || isDetecting}
          >
            <Download className="size-4" />
            <span>Download {exportFormat.toUpperCase()}</span>
          </Button>
        )}

        {exportError ? (
          <Alert variant="destructive">
            <AlertDescription className="text-xs">
              {exportError}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
          <span>
            Processed locally in your browser with original audio preserved.
            Larger videos may take a moment to encode.
          </span>
        </div>
      </div>
    </aside>
  );
}
