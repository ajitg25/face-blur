"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { Smile } from "lucide-react";

import { cn } from "@/lib/utils";

/** A small, fixed set so the picker needs no extra library or download. */
const GROUPS: readonly { label: string; emojis: readonly string[] }[] = [
  {
    label: "faces",
    emojis: [
      "😂",
      "🤣",
      "😭",
      "🥹",
      "😊",
      "🙂",
      "😉",
      "😍",
      "🥰",
      "😘",
      "😎",
      "🤓",
      "🥸",
      "🤔",
      "🤨",
      "😐",
      "😶",
      "🙄",
      "😏",
      "😬",
      "🫠",
      "😴",
      "🤯",
      "🥳",
      "😳",
      "🥺",
      "😢",
      "😡",
      "🤡",
      "💀",
    ],
  },
  {
    label: "hands",
    emojis: [
      "👋",
      "👍",
      "👎",
      "👏",
      "🙌",
      "🙏",
      "🤝",
      "✌️",
      "🤞",
      "🫶",
      "💪",
      "🤙",
    ],
  },
  {
    label: "vibes",
    emojis: [
      "❤️",
      "🧡",
      "💛",
      "💚",
      "💙",
      "💜",
      "🖤",
      "💔",
      "✨",
      "🔥",
      "💯",
      "🎉",
      "👀",
      "💭",
      "💤",
      "🌚",
      "🌈",
      "☕",
      "🍕",
      "🎧",
    ],
  },
];

interface EmojiPickerProps {
  onPick: (emoji: string) => void;
  disabled?: boolean;
}

/** Smiley button that opens a grid of emojis; picking one inserts it. */
export function EmojiPicker({ onPick, disabled }: EmojiPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        disabled={disabled}
        aria-label="Add emoji"
        className="grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40 data-[popup-open]:bg-muted data-[popup-open]:text-foreground"
      >
        <Smile className="size-5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="top"
          align="end"
          sideOffset={10}
          className="z-50"
        >
          <Popover.Popup className="w-[min(20rem,calc(100vw-1.5rem))] origin-[var(--transform-origin)] rounded-2xl border-2 border-foreground/10 bg-card p-2 shadow-[0_4px_0_0] shadow-foreground/10 transition-[opacity,scale] duration-150 outline-none data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="px-1.5 pb-1 text-[11px] font-medium text-muted-foreground">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-8 gap-0.5">
                    {group.emojis.map((e) => (
                      <button
                        key={e}
                        type="button"
                        aria-label={`Add ${e}`}
                        onClick={() => onPick(e)}
                        className={cn(
                          "grid aspect-square place-items-center rounded-lg text-xl leading-none transition-transform outline-none hover:scale-110 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                        )}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
