"use client";

import { BlurControls } from "@/components/editor/BlurControls";
import { ExportControls } from "@/components/editor/ExportControls";
import { FaceSelector } from "@/components/editor/FaceSelector";
import { Separator } from "@/components/ui/separator";

export function FaceSidebar() {
  return (
    <aside
      aria-label="Face selection and blur controls"
      className="flex h-full w-full flex-col bg-card"
    >
      <FaceSelector />
      <Separator />
      <BlurControls />
      <Separator />
      <ExportControls />
    </aside>
  );
}
