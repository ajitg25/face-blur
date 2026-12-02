import Image from "next/image";

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: "sm" | "md";
}

export function Logo({
  className,
  showText = true,
  size = "md",
}: LogoProps) {
  if (!showText) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-lg",
          className
        )}
      >
        <Image
          src="/favicon.png"
          alt="Maskit"
          width={32}
          height={29}
          priority
          className="h-7 w-auto object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-xl transition-colors dark:bg-white/95 dark:px-2",
        className
      )}
    >
      <Image
        src="/logo.png"
        alt="Maskit"
        width={1774}
        height={887}
        priority
        className={cn(
          "w-auto object-contain",
          size === "sm" ? "h-10" : "h-12"
        )}
      />
    </span>
  );
}
