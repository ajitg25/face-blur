"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";

import { EditorLayout } from "@/components/editor/EditorLayout";
import { LandingPage } from "@/components/landing/LandingPage";
import { disposeFaceDetector } from "@/lib/face-detection";
import { useEditorStore } from "@/store/editor-store";

/**
 * Single client shell that switches between the landing page and the editor,
 * and releases MediaPipe WASM resources and object URLs when it unmounts.
 */
export function FaceBlurApp() {
  const imageUrl = useEditorStore((s) => s.imageUrl);
  const imageElement = useEditorStore((s) => s.imageElement);
  const imageMetadata = useEditorStore((s) => s.imageMetadata);
  const clearSession = useEditorStore((s) => s.clearSession);

  const isEditorActive = Boolean(imageUrl && imageElement && imageMetadata);

  useEffect(() => {
    return () => {
      clearSession();
      disposeFaceDetector();
    };
  }, [clearSession]);

  return (
    <AnimatePresence mode="wait">
      {isEditorActive ? (
        <motion.div
          key="editor"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="flex min-h-dvh flex-1 flex-col md:h-dvh md:min-h-0 md:overflow-hidden"
        >
          <EditorLayout />
        </motion.div>
      ) : (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="flex min-h-dvh flex-1 flex-col"
        >
          <LandingPage />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
