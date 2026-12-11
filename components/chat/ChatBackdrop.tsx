import { cn } from "@/lib/utils";

/**
 * A static wall of mask stickers behind the chat. Placement is fixed (not
 * random) so server and client render the same thing.
 */
export const STICKERS = [
  { e: "👽", top: "9%", left: "5%", r: -14, size: "text-5xl" },
  { e: "🐸", top: "26%", left: "13%", r: 9, size: "text-4xl", wide: true },
  { e: "🤡", top: "48%", left: "4%", r: -6, size: "text-5xl" },
  { e: "🦊", top: "70%", left: "11%", r: 12, size: "text-4xl", wide: true },
  { e: "👻", top: "86%", left: "3%", r: -10, size: "text-4xl" },
  { e: "🥸", top: "12%", left: "84%", r: 11, size: "text-5xl" },
  { e: "🐙", top: "31%", left: "91%", r: -8, size: "text-4xl", wide: true },
  { e: "😎", top: "52%", left: "86%", r: 6, size: "text-5xl" },
  { e: "🍄", top: "72%", left: "92%", r: -13, size: "text-4xl", wide: true },
  { e: "🐼", top: "87%", left: "80%", r: 8, size: "text-4xl" },
  { e: "🦄", top: "14%", left: "27%", r: 5, size: "text-3xl", wide: true },
  { e: "🌚", top: "91%", left: "46%", r: -7, size: "text-3xl", wide: true },
  { e: "🤖", top: "60%", left: "22%", r: -16, size: "text-3xl", wide: true },
  { e: "🫠", top: "18%", left: "72%", r: 14, size: "text-3xl", wide: true },
] as const;

export type Sticker = (typeof STICKERS)[number];

/** Look of one sticker; shared with the homepage-to-chat launch animation. */
export function stickerClass(s: Sticker): string {
  return cn(
    "-translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-foreground/10 bg-card p-2 leading-none shadow-[0_2px_0_0] shadow-foreground/10 select-none",
    s.size,
    "wide" in s && s.wide ? "hidden md:block" : "block"
  );
}

/** The dot grid behind the stickers. */
export const DOT_GRID_STYLE = {
  backgroundImage: "radial-gradient(currentColor 1.2px, transparent 1.2px)",
  backgroundSize: "22px 22px",
} as const;

export function ChatBackdrop({ quiet }: { quiet: boolean }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* dot grid */}
      <div
        className="absolute inset-0 text-foreground/[0.09]"
        style={DOT_GRID_STYLE}
      />
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-300 ease-out",
          quiet ? "opacity-[0.16]" : "opacity-100"
        )}
      >
        {STICKERS.map((s) => (
          <span
            key={s.e}
            className={cn("absolute", stickerClass(s))}
            style={{
              top: s.top,
              // keep the whole sticker on screen on narrow windows
              left: `clamp(2.5rem, ${s.left}, calc(100% - 2.5rem))`,
              rotate: `${s.r}deg`,
            }}
          >
            {s.e}
          </span>
        ))}
      </div>
    </div>
  );
}
