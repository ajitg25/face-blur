import { toast } from "sonner";
import { create } from "zustand";

import { trackEvent } from "@/lib/analytics";
import { detectFacesInImage } from "@/lib/face-detection";
import { exportProcessedImage } from "@/lib/image-export";
import { createFaceThumbnail, loadImageFromFile } from "@/lib/image-utils";
import type {
  BlurEffect,
  DetectionStatus,
  ExportFormat,
  ExportStatus,
  ImageMetadata,
  ZoomMode,
} from "@/types/editor";
import type { DetectedFace, FaceBox } from "@/types/face";

export const DEFAULT_BLUR_INTENSITY = 72;
export const DEFAULT_EFFECT_TYPE: BlurEffect = "emoji";
export const DEFAULT_SOLID_COLOR = "#0f172a";
export const DEFAULT_FACE_EMOJI = "😊";
export const DEFAULT_IMAGE_MIN_CONFIDENCE = 0.7;
export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 3.0;
export const ZOOM_STEP = 0.2;
export const MIN_EMOJI_SCALE = 0.4;
export const MAX_EMOJI_SCALE = 4;

export interface LoadImagePayload {
  file: File;
  url: string;
  element: HTMLImageElement;
  metadata: ImageMetadata;
}

export interface EditorState {
  originalFile: File | null;
  imageUrl: string | null;
  imageElement: HTMLImageElement | null;
  image: HTMLImageElement | null;
  imageMetadata: ImageMetadata | null;
  metadata: ImageMetadata | null;

  rawDetectedFaces: DetectedFace[];
  detectedFaces: DetectedFace[];
  faces: DetectedFace[];
  selectedFaceIds: string[];
  selectedIds: string[];
  activeFaceId: string | null;
  /** Face whose emoji is being individually adjusted. */
  emojiTargetId: string | null;
  minFaceConfidence: number;

  blurIntensity: number;
  effectType: BlurEffect;
  solidColor: string;
  faceEmoji: string;

  zoomLevel: number;
  zoomMode: ZoomMode;
  showBefore: boolean;
  showBoundingBoxes: boolean;
  isDrawingMode: boolean;

  detectionStatus: DetectionStatus;
  detectionError: string | null;
  exportStatus: ExportStatus;
}

export interface EditorActions {
  loadImage: (payload: LoadImagePayload | File) => Promise<void>;
  setDetectionStatus: (status: DetectionStatus, error?: string | null) => void;
  setDetectedFaces: (faces: DetectedFace[]) => void;

  toggleFace: (faceId: string) => void;
  addManualFace: (box: FaceBox) => void;
  removeFace: (faceId: string) => void;
  selectAllFaces: () => void;
  selectAll: () => void;
  deselectAllFaces: () => void;
  deselectAll: () => void;
  setActiveFace: (faceId: string | null) => void;
  setEmojiTarget: (faceId: string | null) => void;
  setMinFaceConfidence: (confidence: number) => void;
  setDrawingMode: (enabled: boolean) => void;
  toggleDrawingMode: () => void;

  setBlurIntensity: (intensity: number) => void;
  setEffectType: (effect: BlurEffect) => void;
  setSolidColor: (color: string) => void;
  setFaceEmoji: (emoji: string) => void;
  setFaceEmojiScale: (faceId: string, scale: number) => void;
  setFaceEmojiOffset: (faceId: string, x: number, y: number) => void;
  resetFaceEmoji: (faceId: string) => void;

  setZoomLevel: (zoom: number) => void;
  zoomIn: (currentEffectiveZoom?: number) => void;
  zoomOut: (currentEffectiveZoom?: number) => void;
  fitToScreen: () => void;

  setShowBefore: (show: boolean) => void;
  toggleBeforeAfter: () => void;
  setShowBoundingBoxes: (show: boolean) => void;
  toggleBoundingBoxes: () => void;

  setExportStatus: (status: ExportStatus) => void;
  exportImage: (format: ExportFormat) => Promise<boolean>;
  resetSettings: () => void;
  reset: () => void;
  clearSession: () => void;
  closeImage: () => void;
}

export type EditorStore = EditorState & EditorActions;

const initialState: EditorState = {
  originalFile: null,
  imageUrl: null,
  imageElement: null,
  image: null,
  imageMetadata: null,
  metadata: null,

  rawDetectedFaces: [],
  detectedFaces: [],
  faces: [],
  selectedFaceIds: [],
  selectedIds: [],
  activeFaceId: null,
  emojiTargetId: null,
  minFaceConfidence: DEFAULT_IMAGE_MIN_CONFIDENCE,

  blurIntensity: DEFAULT_BLUR_INTENSITY,
  effectType: DEFAULT_EFFECT_TYPE,
  solidColor: DEFAULT_SOLID_COLOR,
  faceEmoji: DEFAULT_FACE_EMOJI,

  zoomLevel: 1,
  zoomMode: "fit",
  showBefore: false,
  showBoundingBoxes: true,
  isDrawingMode: false,

  detectionStatus: "idle",
  detectionError: null,
  exportStatus: "idle",
};

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  ...initialState,

  loadImage: async (input) => {
    const isFileInput = input instanceof File;
    const payload: LoadImagePayload = isFileInput
      ? { file: input, ...(await loadImageFromFile(input)) }
      : input;

    const prevUrl = get().imageUrl;
    if (prevUrl && prevUrl !== payload.url) {
      URL.revokeObjectURL(prevUrl);
    }

    set({
      originalFile: payload.file,
      imageUrl: payload.url,
      imageElement: payload.element,
      image: payload.element,
      imageMetadata: payload.metadata,
      metadata: payload.metadata,
      rawDetectedFaces: [],
      detectedFaces: [],
      faces: [],
      selectedFaceIds: [],
      selectedIds: [],
      activeFaceId: null,
      emojiTargetId: null,
      zoomLevel: 1,
      zoomMode: "fit",
      showBefore: false,
      showBoundingBoxes: true,
      isDrawingMode: false,
      detectionStatus: "loading",
      detectionError: null,
      exportStatus: "idle",
    });

    if (isFileInput) {
      try {
        const faces = await detectFacesInImage(payload.element, (stage) => {
          if (get().imageUrl === payload.url) {
            set({ detectionStatus: stage, detectionError: null });
          }
        });

        if (get().imageUrl !== payload.url) return;

        get().setDetectedFaces(faces);
        const filteredCount = get().detectedFaces.length;

        if (filteredCount === 0) {
          toast.info("No faces detected in this image.");
        } else {
          toast.success(
            `Detected ${filteredCount} ${filteredCount === 1 ? "face" : "faces"}. All selected for masking.`
          );
        }
      } catch (err) {
        if (get().imageUrl !== payload.url) return;
        const message =
          err instanceof Error
            ? err.message
            : "Failed to initialize on-device face detector.";
        set({ detectionStatus: "error", detectionError: message });
        toast.error(
          "Face detection failed. You can retry or choose another image."
        );
      }
    }
  },

  setDetectionStatus: (status, error = null) =>
    set({
      detectionStatus: status,
      detectionError: error,
    }),

  setDetectedFaces: (faces) => {
    const threshold = get().minFaceConfidence;
    const filtered = faces.filter((f) => f.confidence >= threshold);
    const ids = filtered.map((f) => f.id);
    set({
      rawDetectedFaces: faces,
      detectedFaces: filtered,
      faces: filtered,
      // Select all detected faces by default to protect privacy immediately.
      selectedFaceIds: ids,
      selectedIds: ids,
      activeFaceId: null,
      detectionStatus: "ready",
      detectionError: null,
    });
    trackEvent("image_loaded", { face_count: filtered.length });
  },

  toggleFace: (faceId) =>
    set((state) => {
      const exists = state.selectedFaceIds.includes(faceId);
      const nextIds = exists
        ? state.selectedFaceIds.filter((id) => id !== faceId)
        : [...state.selectedFaceIds, faceId];
      return {
        selectedFaceIds: nextIds,
        selectedIds: nextIds,
        activeFaceId: faceId,
      };
    }),

  selectAllFaces: () =>
    set((state) => {
      const ids = state.detectedFaces.map((f) => f.id);
      return {
        selectedFaceIds: ids,
        selectedIds: ids,
      };
    }),

  selectAll: () => get().selectAllFaces(),

  deselectAllFaces: () =>
    set({
      selectedFaceIds: [],
      selectedIds: [],
    }),

  deselectAll: () => get().deselectAllFaces(),

  setActiveFace: (faceId) => set({ activeFaceId: faceId }),

  setEmojiTarget: (faceId) => set({ emojiTargetId: faceId }),

  setMinFaceConfidence: (confidence) =>
    set((state) => {
      const clamped =
        Math.round(Math.min(0.9, Math.max(0.38, confidence)) * 100) / 100;
      const prevVisibleAutoIds = new Set(
        state.detectedFaces.filter((f) => !f.isManual).map((f) => f.id)
      );
      const prevSelectedIds = new Set(state.selectedFaceIds);
      const manualFaces = state.detectedFaces.filter((f) => f.isManual);
      const filteredAuto = state.rawDetectedFaces.filter(
        (f) => f.confidence >= clamped
      );
      const nextFaces = [...filteredAuto, ...manualFaces];
      const nextSelected = nextFaces
        .filter((f) =>
          prevVisibleAutoIds.has(f.id) || f.isManual
            ? prevSelectedIds.has(f.id)
            : true
        )
        .map((f) => f.id);

      return {
        minFaceConfidence: clamped,
        detectedFaces: nextFaces,
        faces: nextFaces,
        selectedFaceIds: nextSelected,
        selectedIds: nextSelected,
        activeFaceId: nextFaces.some((f) => f.id === state.activeFaceId)
          ? state.activeFaceId
          : null,
      };
    }),

  setDrawingMode: (enabled) =>
    set((state) => ({
      isDrawingMode: enabled,
      // Ensure preview and boxes are visible when entering manual draw mode.
      showBefore: enabled ? false : state.showBefore,
      showBoundingBoxes: enabled ? true : state.showBoundingBoxes,
    })),

  toggleDrawingMode: () =>
    set((state) => {
      const next = !state.isDrawingMode;
      return {
        isDrawingMode: next,
        showBefore: next ? false : state.showBefore,
        showBoundingBoxes: next ? true : state.showBoundingBoxes,
      };
    }),

  addManualFace: (box) => {
    set((state) => {
      const id = `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const thumbnail = state.imageElement
        ? createFaceThumbnail(state.imageElement, box)
        : "";
      const newFace: DetectedFace = {
        id,
        box,
        confidence: 1,
        thumbnail,
        isManual: true,
      };
      const nextFaces = [...state.detectedFaces, newFace];
      const nextSelected = [...state.selectedFaceIds, id];
      return {
        detectedFaces: nextFaces,
        faces: nextFaces,
        selectedFaceIds: nextSelected,
        selectedIds: nextSelected,
        activeFaceId: id,
        isDrawingMode: false,
      };
    });
    trackEvent("manual_face_added");
  },

  removeFace: (faceId) =>
    set((state) => {
      const nextFaces = state.detectedFaces.filter((f) => f.id !== faceId);
      const nextSelected = state.selectedFaceIds.filter((id) => id !== faceId);
      return {
        detectedFaces: nextFaces,
        faces: nextFaces,
        selectedFaceIds: nextSelected,
        selectedIds: nextSelected,
        activeFaceId: state.activeFaceId === faceId ? null : state.activeFaceId,
        emojiTargetId:
          state.emojiTargetId === faceId ? null : state.emojiTargetId,
      };
    }),

  setBlurIntensity: (intensity) =>
    set({
      blurIntensity: Math.min(100, Math.max(5, Math.round(intensity))),
    }),

  setEffectType: (effect) => {
    set({ effectType: effect });
    trackEvent("effect_changed", { effect });
  },

  setSolidColor: (color) => set({ solidColor: color }),

  setFaceEmoji: (emoji) => set({ faceEmoji: emoji }),

  setFaceEmojiScale: (faceId, scale) =>
    set((state) => {
      const clamped = Math.min(
        MAX_EMOJI_SCALE,
        Math.max(MIN_EMOJI_SCALE, scale)
      );
      const nextFaces = state.detectedFaces.map((f) =>
        f.id === faceId ? { ...f, emojiScale: clamped } : f
      );
      return { detectedFaces: nextFaces, faces: nextFaces };
    }),

  setFaceEmojiOffset: (faceId, x, y) =>
    set((state) => {
      const nextFaces = state.detectedFaces.map((f) =>
        f.id === faceId ? { ...f, emojiOffset: { x, y } } : f
      );
      return { detectedFaces: nextFaces, faces: nextFaces };
    }),

  resetFaceEmoji: (faceId) =>
    set((state) => {
      const nextFaces = state.detectedFaces.map((f) =>
        f.id === faceId
          ? { ...f, emojiScale: undefined, emojiOffset: undefined }
          : f
      );
      return { detectedFaces: nextFaces, faces: nextFaces };
    }),

  setZoomLevel: (zoom) =>
    set({
      zoomMode: "custom",
      zoomLevel: clampZoom(zoom),
    }),

  zoomIn: (currentEffectiveZoom) =>
    set((state) => {
      const base =
        state.zoomMode === "fit" && currentEffectiveZoom
          ? currentEffectiveZoom
          : state.zoomLevel;
      return {
        zoomMode: "custom",
        zoomLevel: clampZoom(base + ZOOM_STEP),
      };
    }),

  zoomOut: (currentEffectiveZoom) =>
    set((state) => {
      const base =
        state.zoomMode === "fit" && currentEffectiveZoom
          ? currentEffectiveZoom
          : state.zoomLevel;
      return {
        zoomMode: "custom",
        zoomLevel: clampZoom(base - ZOOM_STEP),
      };
    }),

  fitToScreen: () =>
    set({
      zoomMode: "fit",
      zoomLevel: 1,
    }),

  setShowBefore: (show) => set({ showBefore: show }),

  toggleBeforeAfter: () =>
    set((state) => ({ showBefore: !state.showBefore })),

  setShowBoundingBoxes: (show) => set({ showBoundingBoxes: show }),

  toggleBoundingBoxes: () =>
    set((state) => ({ showBoundingBoxes: !state.showBoundingBoxes })),

  setExportStatus: (status) => set({ exportStatus: status }),

  exportImage: async (format) => {
    const {
      imageElement,
      imageMetadata,
      detectedFaces,
      selectedFaceIds,
      effectType,
      blurIntensity,
      solidColor,
      faceEmoji,
      exportStatus,
    } = get();

    if (!imageElement || !imageMetadata || exportStatus === "exporting") {
      return false;
    }

    set({ exportStatus: "exporting" });

    try {
      const selectedFaces = detectedFaces
        .filter((f) => selectedFaceIds.includes(f.id))
        .map((f) => ({ id: f.id, box: f.box, emojiScale: f.emojiScale, emojiOffset: f.emojiOffset }));

      await exportProcessedImage(
        imageElement,
        {
          faces: selectedFaces,
          effect: effectType,
          intensity: blurIntensity,
          solidColor,
          emoji: faceEmoji,
        },
        format,
        imageMetadata.name
      );

      set({ exportStatus: "success" });
      return true;
    } catch {
      set({ exportStatus: "error" });
      return false;
    }
  },

  resetSettings: () =>
    set((state) => {
      const ids = state.detectedFaces.map((f) => f.id);
      return {
        selectedFaceIds: ids,
        selectedIds: ids,
        activeFaceId: null,
        blurIntensity: DEFAULT_BLUR_INTENSITY,
        effectType: DEFAULT_EFFECT_TYPE,
        solidColor: DEFAULT_SOLID_COLOR,
        faceEmoji: DEFAULT_FACE_EMOJI,
        zoomMode: "fit",
        zoomLevel: 1,
        showBefore: false,
        showBoundingBoxes: true,
        isDrawingMode: false,
      };
    }),

  reset: () => get().resetSettings(),

  clearSession: () => {
    const prevUrl = get().imageUrl;
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }
    set({ ...initialState });
  },

  closeImage: () => get().clearSession(),
}));
