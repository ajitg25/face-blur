"use client";

import { useState } from "react";

import { VideoEditorHeader } from "@/components/video/VideoEditorHeader";
import { VideoPlayerCanvas } from "@/components/video/VideoPlayerCanvas";
import { VideoSidebar } from "@/components/video/VideoSidebar";
import { VideoTimeline } from "@/components/video/VideoTimeline";
import { cn } from "@/lib/utils";

export function VideoEditorLayout() {
  const [isTabletSidebarOpen, setIsTabletSidebarOpen] = useState(true);

  return (
    <div className="flex min-h-dvh flex-col bg-background md:h-dvh md:overflow-hidden">
      <VideoEditorHeader
        isSidebarOpen={isTabletSidebarOpen}
        onToggleSidebar={() => setIsTabletSidebarOpen((open) => !open)}
      />

      <div className="flex flex-1 flex-col md:min-h-0 md:flex-row">
        {/* Main video workspace + timeline (~70% on desktop, preview-first on mobile) */}
        <main className="flex min-h-[420px] flex-col border-b border-border md:h-auto md:min-h-0 md:flex-1 md:border-r md:border-b-0">
          <div className="flex h-[48vh] min-h-[280px] flex-col md:h-auto md:min-h-0 md:flex-1">
            <VideoPlayerCanvas />
          </div>
          <VideoTimeline />
        </main>

        {/* Right sidebar (~30% on desktop, collapsible on tablet, stacked on mobile) */}
        <div
          className={cn(
            "w-full shrink-0 md:h-full md:overflow-hidden lg:block lg:w-[350px] xl:w-[390px]",
            isTabletSidebarOpen ? "md:block md:w-[320px]" : "md:hidden"
          )}
        >
          <VideoSidebar />
        </div>
      </div>
    </div>
  );
}
