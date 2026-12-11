"use client";

import { useEffect, useState } from "react";

/** Bumped when this tab sends a letter, so the counter moves right away. */
export const LETTER_SENT_EVENT = "maskit:letter-sent";

/** "● 1,234 letters passed" pill, like a little mailbox odometer. */
export function LettersCount() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/letters")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { count?: unknown } | null) => {
        if (!cancelled && typeof data?.count === "number") setCount(data.count);
      })
      .catch(() => {});
    const bump = () => setCount((c) => (c === null ? c : c + 1));
    window.addEventListener(LETTER_SENT_EVENT, bump);
    return () => {
      cancelled = true;
      window.removeEventListener(LETTER_SENT_EVENT, bump);
    };
  }, []);

  if (count === null) return null;

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
      <span className="size-1.5 rounded-full bg-rose-500" aria-hidden />
      <span className="font-medium text-foreground">{count.toLocaleString("en-US")}</span>
      <span className="hidden sm:inline">letters passed</span>
      <span className="sm:hidden">letters</span>
    </span>
  );
}
