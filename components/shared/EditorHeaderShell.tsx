"use client";

import { useRef } from "react";
import type { ReactNode } from "react";
import {
  Download,
  LoaderCircle,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from "lucide-react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface EditorHeaderShellProps {
  onHome: () => void;
  /** e.g. "Video Mode" in the image editor. */
  switchModeLabel: string;
  onSwitchMode: () => void;
  fileName?: string;
  /** Small chips after the file name (dimensions, duration…). */
  fileChips?: string[];
  onReset: () => void;
  resetDisabled: boolean;
  /** "photo" or "video". */
  mediaNoun: string;
  newIcon: ReactNode;
  accept: string;
  onFile: (file: File) => void;
  newBusy: boolean;
  newDisabled: boolean;
  onDownload: () => void;
  downloadDisabled: boolean;
  downloadBusy: boolean;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

/** Top bar of the editor. Shared by image + video. */
export function EditorHeaderShell({
  onHome,
  switchModeLabel,
  onSwitchMode,
  fileName,
  fileChips = [],
  onReset,
  resetDisabled,
  mediaNoun,
  newIcon,
  accept,
  onFile,
  newBusy,
  newDisabled,
  onDownload,
  downloadDisabled,
  downloadBusy,
  isSidebarOpen,
  onToggleSidebar,
}: EditorHeaderShellProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur-sm sm:px-5">
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />

      <div className="flex min-w-0 items-center gap-3">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={onHome}
                className="rounded-lg p-1 outline-none transition-opacity hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label="Return to Maskit home"
              >
                <Logo size="sm" />
              </button>
            }
          />
          <TooltipContent side="bottom">Back to home</TooltipContent>
        </Tooltip>

        <button
          type="button"
          onClick={onSwitchMode}
          className="hidden rounded-md border border-border/80 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
        >
          {switchModeLabel}
        </button>

        {fileName ? (
          <div className="hidden min-w-0 items-center gap-2 border-l border-border pl-3 sm:flex">
            <span className="max-w-44 truncate text-sm font-medium text-foreground lg:max-w-64">
              {fileName}
            </span>
            {fileChips.map((chip) => (
              <span
                key={chip}
                className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
              >
                {chip}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <ThemeToggle />

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                onClick={onReset}
                disabled={resetDisabled}
              >
                <RotateCcw className="size-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </Button>
            }
          />
          <TooltipContent side="bottom">
            Restore all faces &amp; default settings
          </TooltipContent>
        </Tooltip>

        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={newDisabled}
        >
          {newBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : newIcon}
          <span className="sm:hidden">New</span>
          <span className="hidden sm:inline">New {mediaNoun}</span>
        </Button>

        <Button
          size="sm"
          onClick={onDownload}
          disabled={downloadDisabled}
          className="shadow-xs"
        >
          {downloadBusy ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <Download className="size-3.5" />
          )}
          <span>Download</span>
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggleSidebar}
          className="hidden md:inline-flex lg:hidden"
          aria-label={isSidebarOpen ? "Hide sidebar" : "Show sidebar"}
        >
          {isSidebarOpen ? (
            <PanelRightClose className="size-4" />
          ) : (
            <PanelRightOpen className="size-4" />
          )}
        </Button>
      </div>
    </header>
  );
}
