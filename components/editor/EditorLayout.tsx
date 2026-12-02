"use client";

import { useState } from "react";

import { EditorHeader } from "@/components/editor/EditorHeader";
import { FaceSidebar } from "@/components/editor/FaceSidebar";
import { ImageCanvas } from "@/components/editor/ImageCanvas";
import { cn } from "@/lib/utils";

export function EditorLayout() {
  const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(true);

  return (
    <div className="flex min-h-dvh flex-col bg-background md:h-dvh md:overflow-hidden">
      <EditorHeader
        isSidebarOpen={isTabletSidebarOpen}
        onToggleSidebar={() => setIsTabletSidebarOpen((open) => !open)}
      />

      <div className="flex flex-1 flex-col md:min-h-0 md:flex-row">
        {/* Main canvas workspace (~70% on desktop, preview-first on mobile) */}
        <main className="flex h-[54vh] min-h-[320px] flex-col border-b border-border md:h-auto md:min-h-0 md:flex-1 md:border-r md:border-b-0">
          <ImageCanvas />
        </main>

        {/* Right sidebar (~30% on desktop, collapsible on tablet, stacked on mobile) */}
        <div
          className={cn(
            "w-full shrink-0 md:h-full md:overflow-hidden lg:block lg:w-[340px] xl:w-[380px]",
            isTabletSidebarOpen ? "md:block md:w-[310px]" : "md:hidden"
          )}
        >
          <FaceSidebar />
        </div>
      </div>
    </div>
  );
}
