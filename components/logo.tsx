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

  const heightClass = size === "sm" ? "h-11" : "h-14";

  return (
    <span className={cn("inline-flex items-center", className)}>
      <Image
        src="/logo.png"
        alt="Maskit"
        width={1774}
        height={887}
        priority
        className={cn("block w-auto object-contain dark:hidden", heightClass)}
      />
      <Image
        src="/logo-dark.png"
        alt="Maskit"
        width={1774}
        height={887}
        priority
        className={cn(
          "hidden w-auto object-contain mix-blend-lighten dark:block",
          heightClass
        )}
      />
    </span>
  );
}
