import { ConversionCanceledError } from "mediabunny";
import { toast } from "sonner";
import { create } from "zustand";

import { trackEvent } from "@/lib/analytics";
import { clampEmojiScale } from "@/lib/image-processing";
import {
  DEFAULT_VIDEO_EFFECT,
  DEFAULT_VIDEO_EMOJI,
  DEFAULT_VIDEO_INTENSITY,
  DEFAULT_VIDEO_SOLID_COLOR,
} from "@/lib/mask-presets";
import {
  startVideoExport,
  type VideoExportController,
} from "@/lib/video-export";
import {
  detectFacesInVideo,
  type SampledFrameDetections,
} from "@/lib/video-face-detection";
import {
  buildTrackingIntervals,
  DEFAULT_MIN_FACE_CONFIDENCE,
  trackVideoFaces,
} from "@/lib/video-tracking";
import { loadVideoFromFile } from "@/lib/video-utils";
import type { FaceBox } from "@/types/face";
import type {
  PersonMaskConfig,
  TrackedObservation,
  TrackedPerson,
  VideoDetectionStatus,
  VideoExportFormat,
  VideoExportStatus,
  VideoMetadata,
} from "@/types/video";

export type VideoManualMode = "off" | "new-person" | "fix-active";

export interface VideoState {
  file: File | null;
  videoUrl: string | null;
  metadata: VideoMetadata | null;

  people: TrackedPerson[];
  activePersonId: string | null;

  detectionStatus: VideoDetectionStatus;
  detectionProgress: number;
  detectionError: string | null;
  minFaceConfidence: number;

  currentTime: number;
  isPlaying: boolean;
  playbackRate: number;
  showBefore: boolean;
  showBoxes: boolean;
  manualMode: VideoManualMode;

  exportStatus: VideoExportStatus;
  exportProgress: number;
  exportFormat: VideoExportFormat;
  exportError: string | null;

  homeMode: "image" | "video";
}

export interface VideoActions {
  loadVideo: (file: File) => Promise<boolean>;
  retryDetection: () => Promise<void>;
  cancelDetection: () => void;

  setCurrentTime: (time: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  setShowBefore: (show: boolean) => void;
  toggleBeforeAfter: () => void;
  setShowBoxes: (show: boolean) => void;
  toggleBoxes: () => void;
  setManualMode: (mode: VideoManualMode) => void;

  setActivePerson: (personId: string | null) => void;
  togglePerson: (personId: string) => void;
  selectAllPeople: () => void;
  deselectAllPeople: () => void;
  setMinFaceConfidence: (confidence: number) => void;

  updatePersonMask: (
    personId: string,
    patch: Partial<PersonMaskConfig>
  ) => void;
  updateAllPeopleMask: (patch: Partial<PersonMaskConfig>) => void;
  applyMaskToAll: (config: PersonMaskConfig) => void;
  setPersonEmojiScale: (personId: string, scale: number) => void;
  setPersonEmojiOffset: (personId: string, x: number, y: number) => void;
  resetPersonEmoji: (personId: string) => void;

  addManualObservation: (
    box: FaceBox,
    timestamp: number,
    thumbnail: string,
    mode: "new-person" | "fix-active"
  ) => void;
  removeObservationNear: (personId: string, timestamp: number) => void;
  mergePersons: (sourceId: string, targetId: string) => void;
  removePerson: (personId: string) => void;

  setExportFormat: (format: VideoExportFormat) => void;
  startExport: (format?: VideoExportFormat) => Promise<void>;
  cancelExport: () => Promise<void>;

  resetVideoSettings: () => void;
  clearVideoSession: () => void;
  /** Hide the post-download banner. */
  dismissExportStatus: () => void;
  setHomeMode: (mode: "image" | "video") => void;
}

export type VideoStore = VideoState & VideoActions;

const initialState: VideoState = {
  file: null,
  videoUrl: null,
  metadata: null,

  people: [],
  activePersonId: null,

  detectionStatus: "idle",
  detectionProgress: 0,
  detectionError: null,
  minFaceConfidence: DEFAULT_MIN_FACE_CONFIDENCE,

  currentTime: 0,
  isPlaying: false,
  playbackRate: 1,
  showBefore: false,
  showBoxes: true,
  manualMode: "off",

  exportStatus: "idle",
  exportProgress: 0,
  exportFormat: "mp4",
  exportError: null,

  homeMode: "image",
};

let activeDetectionAbort: AbortController | null = null;
let activeExportController: VideoExportController | null = null;
let activeRawFrames: SampledFrameDetections[] = [];

function summarizePerson(
  person: TrackedPerson,
  observations: TrackedObservation[]
): TrackedPerson {
  const sorted = [...observations].sort((a, b) => a.timestamp - b.timestamp);
  const { intervals, uncertainIntervals } = buildTrackingIntervals(sorted);
  const avgConfidence =
    sorted.length > 0
      ? Math.round(
          (sorted.reduce((sum, o) => sum + o.confidence, 0) / sorted.length) *
            100
        ) / 100
      : 1;
  const allManual = sorted.length > 0 && sorted.every((o) => o.isManual);

  return {
    ...person,
    observations: sorted,
    intervals,
    uncertainIntervals,
    avgConfidence,
    status: allManual
      ? "manual"
      : uncertainIntervals.length > 0
        ? "review"
        : "confident",
  };
}

async function runVideoDetectionPipeline(
  file: File,
  videoUrl: string,
  metadata: VideoMetadata,
  set: (partial: Partial<VideoState>) => void,
  get: () => VideoStore
): Promise<void> {
  activeDetectionAbort?.abort();
  const controller = new AbortController();
  activeDetectionAbort = controller;

  set({
    detectionStatus: "detecting",
    detectionProgress: 0,
    detectionError: null,
  });

  try {
    const sampled = await detectFacesInVideo({
      file,
      videoUrl,
      duration: metadata.duration,
      width: metadata.width,
      height: metadata.height,
      signal: controller.signal,
      onProgress: (progress) => {
        if (get().videoUrl === videoUrl) {
          set({ detectionProgress: Math.min(0.95, progress * 0.95) });
        }
      },
    });

    if (controller.signal.aborted || get().videoUrl !== videoUrl) return;
    activeRawFrames = sampled;

    set({ detectionStatus: "tracking", detectionProgress: 0.97 });
    await new Promise<void>((r) => requestAnimationFrame(() => r()));

    const tracked = trackVideoFaces(sampled, {
      minConfidence: get().minFaceConfidence,
    });
    if (controller.signal.aborted || get().videoUrl !== videoUrl) return;

    set({
      people: tracked,
      activePersonId: tracked[0]?.id ?? null,
      detectionStatus: "ready",
      detectionProgress: 1,
      detectionError: null,
    });

    trackEvent("video_loaded", {
      people_detected: tracked.length,
    });

    if (tracked.length === 0) {
      toast.info(
        "No faces detected automatically. You can still add masks manually."
      );
    } else {
      const reviewCount = tracked.filter((p) => p.status === "review").length;
      toast.success(
        reviewCount > 0
          ? `Identified ${tracked.length} ${tracked.length === 1 ? "person" : "people"} (${reviewCount} with sections to review).`
          : `Identified ${tracked.length} ${tracked.length === 1 ? "person" : "people"}. All selected for masking.`
      );
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      if (get().videoUrl === videoUrl) {
        set({ detectionStatus: "canceled" });
      }
      return;
    }
    if (get().videoUrl !== videoUrl) return;
    const message =
      err instanceof Error ? err.message : "Video face detection failed.";
    set({
      detectionStatus: "error",
      detectionError: message,
    });
    toast.error(message);
  } finally {
    if (activeDetectionAbort === controller) {
      activeDetectionAbort = null;
    }
  }
}

export const useVideoStore = create<VideoStore>((set, get) => ({
  ...initialState,

  loadVideo: async (file) => {
    const loaded = await loadVideoFromFile(file);

    activeDetectionAbort?.abort();
    if (activeExportController) {
      void activeExportController.cancel();
      activeExportController = null;
    }

    const prevUrl = get().videoUrl;
    if (prevUrl && prevUrl !== loaded.url) {
      URL.revokeObjectURL(prevUrl);
    }
    activeRawFrames = [];

    set({
      file,
      videoUrl: loaded.url,
      metadata: loaded.metadata,
      people: [],
      activePersonId: null,
      detectionStatus: "extracting",
      detectionProgress: 0,
      detectionError: null,
      currentTime: 0,
      isPlaying: false,
      playbackRate: 1,
      showBefore: false,
      showBoxes: true,
      manualMode: "off",
      exportStatus: "idle",
      exportProgress: 0,
      exportError: null,
    });

    void runVideoDetectionPipeline(
      file,
      loaded.url,
      loaded.metadata,
      set,
      get
    );
    return true;
  },

  retryDetection: async () => {
    const { file, videoUrl, metadata } = get();
    if (!file || !videoUrl || !metadata) return;
    await runVideoDetectionPipeline(file, videoUrl, metadata, set, get);
  },

  cancelDetection: () => {
    activeDetectionAbort?.abort();
    activeDetectionAbort = null;
    set({ detectionStatus: "canceled" });
  },

  setCurrentTime: (currentTime) => set({ currentTime }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaybackRate: (playbackRate) => set({ playbackRate }),
  setShowBefore: (showBefore) => set({ showBefore }),
  toggleBeforeAfter: () => set((s) => ({ showBefore: !s.showBefore })),
  setShowBoxes: (showBoxes) => set({ showBoxes }),
  toggleBoxes: () => set((s) => ({ showBoxes: !s.showBoxes })),
  setManualMode: (manualMode) =>
    set((s) => ({
      manualMode,
      showBefore: manualMode !== "off" ? false : s.showBefore,
      showBoxes: manualMode !== "off" ? true : s.showBoxes,
      isPlaying: manualMode !== "off" ? false : s.isPlaying,
    })),

  setActivePerson: (activePersonId) => set({ activePersonId }),

  togglePerson: (personId) =>
    set((s) => ({
      people: s.people.map((p) =>
        p.id === personId ? { ...p, selected: !p.selected } : p
      ),
      activePersonId: personId,
    })),

  selectAllPeople: () =>
    set((s) => ({
      people: s.people.map((p) => ({ ...p, selected: true })),
    })),

  deselectAllPeople: () =>
    set((s) => ({
      people: s.people.map((p) => ({ ...p, selected: false })),
    })),

  setMinFaceConfidence: (confidence) => {
    const clamped = Math.round(Math.min(0.9, Math.max(0.45, confidence)) * 100) / 100;
    const { people, activePersonId } = get();
    if (activeRawFrames.length === 0) {
      set({ minFaceConfidence: clamped });
      return;
    }

    const baseMask =
      people.find((p) => p.id === activePersonId)?.maskConfig ??
      people[0]?.maskConfig;
    const retracked = trackVideoFaces(activeRawFrames, {
      minConfidence: clamped,
    }).map((person) =>
      baseMask ? { ...person, maskConfig: { ...baseMask } } : person
    );

    const manualPeople = people.filter((p) => p.status === "manual");
    const merged = [...retracked, ...manualPeople].map((p, idx) => ({
      ...p,
      label: `Face ${idx + 1}`,
    }));

    set({
      minFaceConfidence: clamped,
      people: merged,
      activePersonId:
        merged.find((p) => p.id === activePersonId)?.id ??
        merged[0]?.id ??
        null,
    });
  },

  updatePersonMask: (personId, patch) => {
    set((s) => ({
      people: s.people.map((p) =>
        p.id === personId
          ? { ...p, maskConfig: { ...p.maskConfig, ...patch } }
          : p
      ),
    }));
    if (patch.effect) {
      trackEvent("video_effect_changed", { effect: patch.effect });
    }
  },

  updateAllPeopleMask: (patch) => {
    set((s) => ({
      people: s.people.map((p) => ({
        ...p,
        maskConfig: { ...p.maskConfig, ...patch },
      })),
    }));
    if (patch.effect) {
      trackEvent("video_effect_changed", { effect: patch.effect });
    }
  },

  applyMaskToAll: (config) =>
    set((s) => ({
      people: s.people.map((p) => ({
        ...p,
        // Size/position are per-face adjustments; keep each person's own.
        maskConfig: {
          ...config,
          emojiScale: p.maskConfig.emojiScale,
          emojiOffset: p.maskConfig.emojiOffset,
        },
      })),
    })),

  setPersonEmojiScale: (personId, scale) =>
    set((s) => ({
      people: s.people.map((p) =>
        p.id === personId
          ? {
              ...p,
              maskConfig: { ...p.maskConfig, emojiScale: clampEmojiScale(scale) },
            }
          : p
      ),
    })),

  setPersonEmojiOffset: (personId, x, y) =>
    set((s) => ({
      people: s.people.map((p) =>
        p.id === personId
          ? { ...p, maskConfig: { ...p.maskConfig, emojiOffset: { x, y } } }
          : p
      ),
    })),

  resetPersonEmoji: (personId) =>
    set((s) => ({
      people: s.people.map((p) =>
        p.id === personId
          ? {
              ...p,
              maskConfig: {
                ...p.maskConfig,
                emojiScale: undefined,
                emojiOffset: undefined,
              },
            }
          : p
      ),
    })),

  addManualObservation: (box, timestamp, thumbnail, mode) =>
    set((s) => {
      const cleanObs: TrackedObservation = {
        timestamp,
        box,
        confidence: 1,
        isManual: true,
        isUncertain: false,
      };

      if (mode === "fix-active" && s.activePersonId) {
        const target = s.people.find((p) => p.id === s.activePersonId);
        if (target) {
          // Replace any existing observation within 0.18s of this timestamp to cleanly correct it.
          const filtered = target.observations.filter(
            (o) => Math.abs(o.timestamp - timestamp) > 0.18
          );
          const updated = summarizePerson(target, [...filtered, cleanObs]);
          return {
            people: s.people.map((p) => (p.id === target.id ? updated : p)),
            manualMode: "off",
          };
        }
      }

      const nextIndex = s.people.length + 1;
      const newId = `person-manual-${Date.now()}`;
      const created = summarizePerson(
        {
          id: newId,
          label: `Face ${nextIndex}`,
          thumbnail,
          selected: true,
          maskConfig: {
            effect: DEFAULT_VIDEO_EFFECT,
            intensity: DEFAULT_VIDEO_INTENSITY,
            solidColor: DEFAULT_VIDEO_SOLID_COLOR,
            emoji: DEFAULT_VIDEO_EMOJI,
          },
          observations: [cleanObs],
          intervals: [],
          uncertainIntervals: [],
          avgConfidence: 1,
          status: "manual",
        },
        [cleanObs]
      );

      return {
        people: [...s.people, created],
        activePersonId: newId,
        manualMode: "off",
      };
    }),

  removeObservationNear: (personId, timestamp) =>
    set((s) => {
      const target = s.people.find((p) => p.id === personId);
      if (!target) return s;

      const remaining = target.observations.filter(
        (o) => Math.abs(o.timestamp - timestamp) > 0.3
      );
      if (remaining.length === 0) {
        const nextPeople = s.people.filter((p) => p.id !== personId);
        return {
          people: nextPeople,
          activePersonId:
            s.activePersonId === personId
              ? (nextPeople[0]?.id ?? null)
              : s.activePersonId,
        };
      }

      const updated = summarizePerson(target, remaining);
      return {
        people: s.people.map((p) => (p.id === personId ? updated : p)),
      };
    }),

  mergePersons: (sourceId, targetId) =>
    set((s) => {
      if (sourceId === targetId) return s;
      const source = s.people.find((p) => p.id === sourceId);
      const target = s.people.find((p) => p.id === targetId);
      if (!source || !target) return s;

      const combined = [...target.observations, ...source.observations].map(
        (o) => ({ ...o, isUncertain: false })
      );
      // Deduplicate timestamps within 0.1s, keeping higher confidence.
      combined.sort((a, b) => a.timestamp - b.timestamp);
      const deduped: TrackedObservation[] = [];
      for (const obs of combined) {
        const last = deduped[deduped.length - 1];
        if (last && Math.abs(last.timestamp - obs.timestamp) < 0.1) {
          if (obs.confidence > last.confidence) {
            deduped[deduped.length - 1] = obs;
          }
        } else {
          deduped.push(obs);
        }
      }

      const merged = summarizePerson(target, deduped);
      const nextPeople = s.people
        .filter((p) => p.id !== sourceId)
        .map((p) => (p.id === targetId ? merged : p));

      return {
        people: nextPeople,
        activePersonId: targetId,
      };
    }),

  removePerson: (personId) =>
    set((s) => {
      const nextPeople = s.people.filter((p) => p.id !== personId);
      return {
        people: nextPeople,
        activePersonId:
          s.activePersonId === personId
            ? (nextPeople[0]?.id ?? null)
            : s.activePersonId,
      };
    }),

  setExportFormat: (exportFormat) => set({ exportFormat }),

  startExport: async (requestedFormat) => {
    const { file, metadata, people, exportFormat, exportStatus } = get();
    if (!file || !metadata || exportStatus === "exporting") return;

    const format = requestedFormat ?? exportFormat;
    set({
      exportStatus: "exporting",
      exportProgress: 0,
      exportError: null,
      isPlaying: false,
    });

    const controller = startVideoExport({
      file,
      people,
      format,
      originalFilename: metadata.name,
      duration: metadata.duration,
      width: metadata.width,
      height: metadata.height,
      hasAudio: metadata.hasAudio,
      codec: metadata.codec,
      nativePlayable: metadata.nativePlayable,
      onProgress: (progress) => {
        if (get().exportStatus === "exporting") {
          set({ exportProgress: progress });
        }
      },
      onFormatFallback: (actualFormat) => {
        toast.info(
          `MP4 encoding is unavailable in this browser; exporting as ${actualFormat.toUpperCase()} instead.`
        );
      },
    });
    activeExportController = controller;

    try {
      const result = await controller.promise;
      set({
        exportStatus: "success",
        exportProgress: 1,
        exportFormat: result.format,
      });
      toast.success(`Exported ${result.filename}`);
    } catch (err) {
      if (err instanceof ConversionCanceledError) {
        set({
          exportStatus: "canceled",
          exportProgress: 0,
        });
        toast.info("Video export canceled.");
        return;
      }
      const message =
        err instanceof Error ? err.message : "Failed to export masked video.";
      set({
        exportStatus: "error",
        exportError: message,
      });
      toast.error(message);
    } finally {
      if (activeExportController === controller) {
        activeExportController = null;
      }
    }
  },

  cancelExport: async () => {
    if (activeExportController) {
      await activeExportController.cancel();
    }
  },

  resetVideoSettings: () =>
    set((s) => ({
      people: s.people.map((p) => ({
        ...p,
        selected: true,
        maskConfig: {
          effect: DEFAULT_VIDEO_EFFECT,
          intensity: DEFAULT_VIDEO_INTENSITY,
          solidColor: DEFAULT_VIDEO_SOLID_COLOR,
          emoji: DEFAULT_VIDEO_EMOJI,
        },
      })),
      showBefore: false,
      showBoxes: true,
      manualMode: "off",
    })),

  clearVideoSession: () => {
    activeDetectionAbort?.abort();
    activeDetectionAbort = null;
    activeRawFrames = [];
    if (activeExportController) {
      void activeExportController.cancel();
      activeExportController = null;
    }
    const prevUrl = get().videoUrl;
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }
    set({ ...initialState, homeMode: get().homeMode });
  },

  setHomeMode: (homeMode) => set({ homeMode }),

  dismissExportStatus: () => set({ exportStatus: "idle" }),
}));
