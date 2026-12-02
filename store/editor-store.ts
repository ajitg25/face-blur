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
export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 3.0;
export const ZOOM_STEP = 0.2;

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

  detectedFaces: DetectedFace[];
  faces: DetectedFace[];
  selectedFaceIds: string[];
  selectedIds: string[];
  activeFaceId: string | null;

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
  setDrawingMode: (enabled: boolean) => void;
  toggleDrawingMode: () => void;

  setBlurIntensity: (intensity: number) => void;
  setEffectType: (effect: BlurEffect) => void;
  setSolidColor: (color: string) => void;
  setFaceEmoji: (emoji: string) => void;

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

  detectedFaces: [],
  faces: [],
  selectedFaceIds: [],
  selectedIds: [],
  activeFaceId: null,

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
      detectedFaces: [],
      faces: [],
      selectedFaceIds: [],
      selectedIds: [],
      activeFaceId: null,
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

        if (faces.length === 0) {
          toast.info("No faces detected in this image.");
        } else {
          toast.success(
            `Detected ${faces.length} ${faces.length === 1 ? "face" : "faces"} — all selected for blurring.`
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
    const ids = faces.map((f) => f.id);
    set({
      detectedFaces: faces,
      faces,
      // Select all detected faces by default to protect privacy immediately.
      selectedFaceIds: ids,
      selectedIds: ids,
      activeFaceId: null,
      detectionStatus: "ready",
      detectionError: null,
    });
    trackEvent("image_loaded", { face_count: faces.length });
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
        .map((f) => ({ id: f.id, box: f.box }));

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
