import { ScanFace } from "lucide-react";

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showText?: boolean;
}

export function Logo({ className, showText = true }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-heading font-semibold tracking-tight text-foreground",
        className
      )}
    >
      <span className="flex size-7 items-center justify-center rounded-[0.6rem] bg-primary text-primary-foreground shadow-sm">
        <ScanFace className="size-4" />
      </span>
      {showText ? (
        <span className="text-[0.95rem] leading-none">FaceBlur</span>
      ) : null}
    </span>
  );
}
