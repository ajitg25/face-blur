"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Crosshair, Merge, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { ExportPanel } from "@/components/shared/ExportPanel";
import { FaceListPanel } from "@/components/shared/FaceListPanel";
import type { FaceListEntry } from "@/components/shared/FaceListPanel";
import { MaskStylePanel } from "@/components/shared/MaskStylePanel";
import type { StyleScope } from "@/components/shared/MaskStylePanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatDimensions } from "@/lib/image-utils";
import { describeMaskStyle } from "@/lib/mask-presets";
import { formatDuration } from "@/lib/video-utils";
import { useVideoStore } from "@/store/video-store";
import type { TrackedPerson, VideoExportFormat } from "@/types/video";

const VIDEO_FORMATS = ["mp4", "webm"] as const satisfies readonly VideoExportFormat[];
const VIDEO_FILTER_PRESETS = [
  { label: "Sensitive", value: 0.5 },
  { label: "Balanced", value: 0.7 },
  { label: "Strict", value: 0.8 },
] as const;

function StatusBadge({ person }: { person: TrackedPerson }) {
  if (person.status === "review") {
    return (
      <Badge
        variant="outline"
        className="h-4 border-amber-500/40 bg-amber-500/10 px-1 text-[10px] text-amber-600 dark:text-amber-400"
      >
        <AlertTriangle className="mr-0.5 size-2.5" />
        Review ({person.uncertainIntervals.length})
      </Badge>
    );
  }
  if (person.status === "manual") {
    return (
      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
        Manual
      </span>
    );
  }
  return (
    <Badge
      variant="outline"
      className="h-4 border-emerald-500/30 bg-emerald-500/10 px-1 text-[10px] text-emerald-600 dark:text-emerald-400"
    >
      <CheckCircle2 className="mr-0.5 size-2.5" />
      Tracked
    </Badge>
  );
}

export function VideoSidebar() {
  const [scope, setScope] = useState<StyleScope>("all");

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
  const setPersonEmojiScale = useVideoStore((s) => s.setPersonEmojiScale);
  const resetPersonEmoji = useVideoStore((s) => s.resetPersonEmoji);
  const setManualMode = useVideoStore((s) => s.setManualMode);
  const setCurrentTime = useVideoStore((s) => s.setCurrentTime);
  const setIsPlaying = useVideoStore((s) => s.setIsPlaying);
  const removeObservationNear = useVideoStore((s) => s.removeObservationNear);
  const mergePersons = useVideoStore((s) => s.mergePersons);
  const removePerson = useVideoStore((s) => s.removePerson);
  const setExportFormat = useVideoStore((s) => s.setExportFormat);
  const startExport = useVideoStore((s) => s.startExport);
  const cancelExport = useVideoStore((s) => s.cancelExport);

  const focused =
    people.find((p) => p.id === activePersonId) ?? people[0] ?? null;
  const isDetecting =
    detectionStatus === "extracting" ||
    detectionStatus === "detecting" ||
    detectionStatus === "tracking";

  const jumpToPerson = (person: TrackedPerson) => {
    setIsPlaying(false);
    setActivePerson(person.id);
    const nextTime =
      person.uncertainIntervals[0]?.start ?? person.intervals[0]?.start;
    if (typeof nextTime === "number") setCurrentTime(nextTime);
  };

  const entries: FaceListEntry[] = people.map((person) => {
    const firstInterval = person.intervals[0];
    return {
      id: person.id,
      label: person.label,
      thumbnail: person.thumbnail,
      hidden: person.selected,
      styleLabel: describeMaskStyle(person.maskConfig),
      removable: person.status === "manual",
      badge: <StatusBadge person={person} />,
      meta: firstInterval ? (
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
      ) : null,
    };
  });

  return (
    <aside
      aria-label="Face selection and mask controls"
      className="flex h-full w-full flex-col overflow-y-auto bg-card"
    >
      <FaceListPanel
        entries={entries}
        focusedId={focused?.id ?? null}
        isDetecting={isDetecting}
        detectingTitle="Scanning frames for faces…"
        detectingHint="Faces will appear here automatically."
        mediaNoun="video"
        isAdding={manualMode === "new-person"}
        onToggleAdd={() =>
          setManualMode(manualMode === "new-person" ? "off" : "new-person")
        }
        onSelectAll={selectAllPeople}
        onDeselectAll={deselectAllPeople}
        onToggleHidden={togglePerson}
        onFocus={setActivePerson}
        onRemove={removePerson}
        filter={{
          value: minFaceConfidence,
          min: 0.45,
          max: 0.88,
          presets: VIDEO_FILTER_PRESETS,
          onChange: setMinFaceConfidence,
        }}
      />
      <Separator />

      {focused ? (
        <MaskStylePanel
          style={focused.maskConfig}
          onChange={(patch) =>
            scope === "face"
              ? updatePersonMask(focused.id, patch)
              : updateAllPeopleMask(patch)
          }
          scope={scope}
          onScopeChange={setScope}
          focusedLabel={people.length > 1 ? focused.label : null}
          emojiPlacement={
            focused.maskConfig.effect === "emoji"
              ? {
                  label: focused.label,
                  scale: focused.maskConfig.emojiScale ?? 1,
                  adjusted:
                    (focused.maskConfig.emojiScale ?? 1) !== 1 ||
                    focused.maskConfig.emojiOffset !== undefined,
                  onScaleChange: (scale) =>
                    setPersonEmojiScale(focused.id, scale),
                  onReset: () => resetPersonEmoji(focused.id),
                }
              : null
          }
          mediaNoun="video"
        />
      ) : null}

      {focused ? (
        <div className="space-y-2 px-4 pb-3.5">
          {/* Video only: fix tracking at the current time */}
          <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>Fix tracking for {focused.label}</span>
              <span className="font-mono">at {formatDuration(currentTime)}</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <Button
                variant={manualMode === "fix-active" ? "default" : "outline"}
                size="xs"
                onClick={() =>
                  setManualMode(manualMode === "fix-active" ? "off" : "fix-active")
                }
              >
                <Crosshair className="size-3" />
                <span>Fix box here</span>
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  removeObservationNear(focused.id, currentTime);
                  toast.info(
                    `Removed ${focused.label} detection near ${formatDuration(currentTime)}.`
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
                  removePerson(focused.id);
                  toast.info(`Removed ${focused.label}.`);
                }}
                className="text-destructive hover:text-destructive"
                aria-label={`Remove ${focused.label}`}
              >
                <Trash2 className="size-3" />
              </Button>
            </div>

            {people.length > 1 ? (
              <div className="flex items-center gap-2 pt-0.5">
                <Merge className="size-3 shrink-0 text-muted-foreground" />
                <select
                  aria-label={`Merge ${focused.label} into another face`}
                  defaultValue=""
                  onChange={(e) => {
                    const targetId = e.target.value;
                    e.target.value = "";
                    if (!targetId) return;
                    const target = people.find((p) => p.id === targetId);
                    mergePersons(focused.id, targetId);
                    toast.success(
                      `Merged ${focused.label} into ${target?.label ?? "target face"}.`
                    );
                  }}
                  className="h-7 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="" disabled>
                    Merge {focused.label} into...
                  </option>
                  {people
                    .filter((p) => p.id !== focused.id)
                    .map((other) => (
                      <option key={other.id} value={other.id}>
                        {other.label}
                      </option>
                    ))}
                </select>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <Separator />
      <ExportPanel
        formats={VIDEO_FORMATS}
        format={exportFormat}
        onFormatChange={setExportFormat}
        onDownload={() => void startExport(exportFormat)}
        disabled={!metadata || isDetecting}
        busy={exportStatus === "exporting"}
        progress={exportProgress}
        onCancel={() => void cancelExport()}
        error={exportError}
        info={metadata ? formatDimensions(metadata.width, metadata.height) : undefined}
        note="Processed locally in your browser with original audio preserved. Larger videos may take a moment."
      />
    </aside>
  );
}
