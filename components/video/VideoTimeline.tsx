"use client";

import { useMemo, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { AlertTriangle } from "lucide-react";

import { formatDuration } from "@/lib/video-utils";
import { cn } from "@/lib/utils";
import { useVideoStore } from "@/store/video-store";

export function VideoTimeline() {
  const trackRef = useRef<HTMLDivElement>(null);

  const metadata = useVideoStore((s) => s.metadata);
  const people = useVideoStore((s) => s.people);
  const activePersonId = useVideoStore((s) => s.activePersonId);
  const currentTime = useVideoStore((s) => s.currentTime);
  const detectionStatus = useVideoStore((s) => s.detectionStatus);
  const setCurrentTime = useVideoStore((s) => s.setCurrentTime);
  const setIsPlaying = useVideoStore((s) => s.setIsPlaying);
  const setActivePerson = useVideoStore((s) => s.setActivePerson);

  const duration = metadata?.duration ?? 0;

  const ticks = useMemo(() => {
    if (duration <= 0) return [0];
    const count = 4;
    return Array.from({ length: count + 1 }, (_, idx) => (duration * idx) / count);
  }, [duration]);

  const totalUncertainSegments = useMemo(
    () => people.reduce((acc, p) => acc + p.uncertainIntervals.length, 0),
    [people]
  );

  if (!metadata || duration <= 0) return null;

  const seekFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(Math.max(0, (clientX - rect.left) / rect.width), 1);
    setCurrentTime(ratio * duration);
  };

  const handleTrackPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsPlaying(false);
    event.currentTarget.setPointerCapture(event.pointerId);
    seekFromClientX(event.clientX);
  };

  const handleTrackPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    seekFromClientX(event.clientX);
  };

  const handleTrackPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const playheadPct = Math.min(100, Math.max(0, (currentTime / duration) * 100));

  return (
    <div className="shrink-0 border-t border-border bg-background px-3 py-2.5 sm:px-4">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="font-medium text-foreground">Timeline</span>
          {people.length > 0 ? (
            <span>
              {people.length} {people.length === 1 ? "person" : "people"} tracked
            </span>
          ) : detectionStatus === "ready" ? (
            <span>No faces detected</span>
          ) : null}
        </div>

        {totalUncertainSegments > 0 ? (
          <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="size-3" />
            <span>
              {totalUncertainSegments} uncertain{" "}
              {totalUncertainSegments === 1 ? "interval" : "intervals"} (click
              amber bars to review)
            </span>
          </div>
        ) : null}
      </div>

      {/* Scrubbable timeline body */}
      <div className="flex gap-2">
        {/* Left column labels aligned with person rows */}
        <div className="flex w-20 shrink-0 flex-col sm:w-24">
          <div className="h-5" />
          <div className="max-h-28 space-y-1.5 overflow-y-auto pr-1">
            {people.map((person) => {
              const isActive = person.id === activePersonId;
              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => {
                    setActivePerson(person.id);
                    const firstInterval = person.intervals[0];
                    if (firstInterval) {
                      setIsPlaying(false);
                      setCurrentTime(firstInterval.start);
                    }
                  }}
                  className={cn(
                    "flex h-5 w-full items-center gap-1.5 truncate rounded px-1.5 text-left text-[11px] font-medium transition-colors",
                    isActive
                      ? "bg-primary/12 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      person.selected ? "bg-primary" : "bg-muted-foreground/40"
                    )}
                  />
                  <span className="truncate">{person.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right scrubbable tracks + playhead */}
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={handleTrackPointerUp}
          className="relative min-w-0 flex-1 cursor-ew-resize select-none"
        >
          {/* Ruler ticks */}
          <div className="relative h-5 border-b border-border/70">
            {ticks.map((tick, idx) => {
              const leftPct = duration > 0 ? (tick / duration) * 100 : 0;
              return (
                <span
                  key={idx}
                  style={{ left: `${leftPct}%` }}
                  className={cn(
                    "pointer-events-none absolute top-0.5 font-mono text-[10px] text-muted-foreground",
                    idx === 0
                      ? "translate-x-0"
                      : idx === ticks.length - 1
                        ? "-translate-x-full"
                        : "-translate-x-1/2"
                  )}
                >
                  {formatDuration(tick)}
                </span>
              );
            })}
          </div>

          {/* Person interval tracks */}
          <div className="max-h-28 space-y-1.5 overflow-y-auto pt-1">
            {people.length === 0 ? (
              <div className="h-5 rounded bg-muted/60" />
            ) : (
              people.map((person) => {
                const isActive = person.id === activePersonId;
                return (
                  <div
                    key={person.id}
                    className={cn(
                      "relative h-5 overflow-hidden rounded border border-border/50 bg-muted/45",
                      isActive && "border-primary/40 bg-muted/70"
                    )}
                  >
                    {person.intervals.map((interval, idx) => {
                      const leftPct = Math.max(
                        0,
                        (interval.start / duration) * 100
                      );
                      const widthPct = Math.max(
                        0.8,
                        ((interval.end - interval.start) / duration) * 100
                      );
                      return (
                        <div
                          key={idx}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                          }}
                          className={cn(
                            "absolute inset-y-0.5 rounded-xs",
                            person.selected
                              ? isActive
                                ? "bg-primary/80"
                                : "bg-primary/45"
                              : "bg-muted-foreground/30"
                          )}
                        />
                      );
                    })}

                    {/* Highlighted uncertain intervals */}
                    {person.uncertainIntervals.map((interval, idx) => {
                      const leftPct = Math.max(
                        0,
                        (interval.start / duration) * 100
                      );
                      const widthPct = Math.max(
                        1.2,
                        ((interval.end - interval.start) / duration) * 100
                      );
                      return (
                        <button
                          key={`u-${idx}`}
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsPlaying(false);
                            setActivePerson(person.id);
                            setCurrentTime(interval.start);
                          }}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                          }}
                          title={`Uncertain tracking for ${person.label} (${formatDuration(interval.start)} - ${formatDuration(interval.end)})`}
                          className="absolute inset-y-0 rounded-xs bg-amber-400/90 ring-1 ring-amber-600/40 hover:bg-amber-300"
                        />
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>

          {/* Playhead needle */}
          <div
            style={{ left: `${playheadPct}%` }}
            className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-primary"
          >
            <div className="mx-auto -mt-0.5 size-2.5 rounded-full border-2 border-background bg-primary shadow-xs" />
          </div>
        </div>
      </div>
    </div>
  );
}
