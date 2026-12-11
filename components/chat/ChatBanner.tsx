import { ArrowRight } from "lucide-react";

import { ChatLaunchButton } from "@/components/chat/ChatLaunchButton";
import { OnlineBadge } from "@/components/chat/OnlineBadge";

const FACES = ["😎", "👽", "🐸"] as const;

/** Homepage announcement for stranger chat; the button plays the launch animation. */
export function ChatBanner() {
  return (
    <div className="mx-auto mb-5 flex w-fit max-w-full -rotate-1 animate-[chat-card-in_420ms_cubic-bezier(0.2,0.9,0.3,1.2)] flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl border-2 border-foreground bg-foreground py-2 pr-2 pl-3 text-left text-background shadow-[0_4px_0_0] shadow-[oklch(0.9_0.21_128)] transition-transform hover:rotate-0 motion-reduce:animate-none sm:flex-nowrap">
      <span aria-hidden className="flex -space-x-2">
        {FACES.map((f, i) => (
          <span
            key={f}
            className="grid size-8 place-items-center rounded-full border-2 border-foreground bg-background text-lg leading-none"
            style={{ rotate: `${(i - 1) * 10}deg` }}
          >
            {f}
          </span>
        ))}
      </span>
      <p className="text-[15px] leading-tight font-semibold sm:text-base">
        <span className="mr-1.5 rounded-md bg-[oklch(0.9_0.21_128)] px-1.5 py-0.5 text-xs font-bold tracking-wide text-[oklch(0.24_0.05_135)] uppercase">
          New
        </span>
        Now you can chat anonymously
      </p>
      <OnlineBadge className="border-background/20 bg-background/10 text-background" />
      <ChatLaunchButton className="h-9 border-background/20 px-3.5">
        Chat now
        <ArrowRight className="size-4" />
      </ChatLaunchButton>
    </div>
  );
}
