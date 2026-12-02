import { Lock } from "lucide-react";

import { Logo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-card/30">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 py-9 text-base text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Logo />
          <span className="hidden text-border sm:inline">|</span>
          <span className="inline-flex items-center gap-2">
            <Lock className="size-4" />
            All processing runs locally in your browser
          </span>
        </div>

        <div className="flex items-center gap-6">
          <a href="#features" className="transition-colors hover:text-foreground">
            Features
          </a>
          <a
            href="#how-it-works"
            className="transition-colors hover:text-foreground"
          >
            How it works
          </a>
          <a href="#privacy" className="transition-colors hover:text-foreground">
            Privacy
          </a>
        </div>
      </div>
    </footer>
  );
}
