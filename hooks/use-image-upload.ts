"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

import { detectFacesInImage } from "@/lib/face-detection";
import { loadImageFromFile, validateImageFile } from "@/lib/image-utils";
import { useEditorStore } from "@/store/editor-store";

export interface UseImageUploadReturn {
  isProcessingFile: boolean;
  uploadProgress: number;
  uploadError: string | null;
  clearError: () => void;
  processFile: (file: File) => Promise<boolean>;
}

/**
 * Shared upload pipeline used by both the landing dropzone and editor "New image" action.
 * Handles validation, local decoding, store hydration, and MediaPipe face detection.
 */
export function useImageUpload(): UseImageUploadReturn {
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadImage = useEditorStore((s) => s.loadImage);
  const setDetectionStatus = useEditorStore((s) => s.setDetectionStatus);
  const setDetectedFaces = useEditorStore((s) => s.setDetectedFaces);

  const clearError = useCallback(() => setUploadError(null), []);

  const processFile = useCallback(
    async (file: File): Promise<boolean> => {
      setUploadError(null);

      const validation = validateImageFile(file);
      if (!validation.valid) {
        setUploadError(validation.error);
        toast.error(validation.error);
        return false;
      }

      setIsProcessingFile(true);
      setUploadProgress(25);

      try {
        const loaded = await loadImageFromFile(file);
        setUploadProgress(65);

        loadImage({
          file,
          url: loaded.url,
          element: loaded.element,
          metadata: loaded.metadata,
        });

        setUploadProgress(100);
        setIsProcessingFile(false);

        try {
          const faces = await detectFacesInImage(loaded.element, (stage) => {
            if (useEditorStore.getState().imageUrl === loaded.url) {
              setDetectionStatus(stage);
            }
          });

          if (useEditorStore.getState().imageUrl !== loaded.url) {
            return true;
          }

          setDetectedFaces(faces);
          const visibleCount = useEditorStore.getState().detectedFaces.length;

          if (visibleCount === 0) {
            toast.info("No faces detected in this image.");
          } else {
            toast.success(
              `Detected ${visibleCount} ${visibleCount === 1 ? "face" : "faces"}. All selected for masking.`
            );
          }
        } catch (detectionErr) {
          if (useEditorStore.getState().imageUrl !== loaded.url) {
            return true;
          }
          const message =
            detectionErr instanceof Error
              ? detectionErr.message
              : "Failed to initialize on-device face detector.";
          setDetectionStatus("error", message);
          toast.error(
            "Face detection failed. You can retry or choose another image."
          );
        }

        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Could not load the selected image.";
        setUploadError(message);
        toast.error(message);
        setIsProcessingFile(false);
        setUploadProgress(0);
        return false;
      }
    },
    [loadImage, setDetectedFaces, setDetectionStatus]
  );

  return {
    isProcessingFile,
    uploadProgress,
    uploadError,
    clearError,
    processFile,
  };
}
