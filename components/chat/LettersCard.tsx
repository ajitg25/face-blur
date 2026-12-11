"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { countryFlag, countryName } from "@/lib/chat/country";
import {
  LETTER_MAX_LENGTH,
  letterProblem,
  type Letter,
} from "@/lib/chat/letters";
import { cn } from "@/lib/utils";

import { LETTER_SENT_EVENT } from "./LettersCount";

const MINE_KEY = "maskit-my-letters";

type Mode =
  | { kind: "menu" }
  | { kind: "loading" }
  | { kind: "reading"; letter: Letter }
  | { kind: "empty" }
  | { kind: "writing" }
  | { kind: "sent" };

function myLetterIds(): string[] {
  try {
    const raw = sessionStorage.getItem(MINE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function rememberMine(id: string) {
  try {
    sessionStorage.setItem(MINE_KEY, JSON.stringify([...myLetterIds(), id].slice(-50)));
  } catch {
    // Private mode etc.: worst case you might read your own letter.
  }
}

/**
 * "Leave a letter for the next stranger" while waiting for a match. Letters
 * are kept; opening the mailbox shows the newest one (never your own).
 */
export function LettersCard({
  showCountry,
  accentClassName,
  waiting,
  className,
}: {
  showCountry: boolean;
  accentClassName: string;
  /** True on the "finding your stranger" screen, false on the start screen. */
  waiting: boolean;
  className?: string;
}) {
  /** Only show the mailbox when the server can actually reach it. */
  const [available, setAvailable] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: "menu" });
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/letters")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { count?: unknown } | null) => {
        if (!cancelled) setAvailable(typeof data?.count === "number");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!available) return null;

  const open = async () => {
    setError("");
    setMode({ kind: "loading" });
    try {
      const res = await fetch("/api/letters/take", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exclude: myLetterIds() }),
      });
      const data = (await res.json()) as { letter?: Letter | null; error?: string };
      if (!res.ok) throw new Error(data.error || "couldn't open the mailbox.");
      setMode(data.letter ? { kind: "reading", letter: data.letter } : { kind: "empty" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "couldn't open the mailbox.");
      setMode({ kind: "menu" });
    }
  };

  const send = async () => {
    const problem = letterProblem(draft);
    if (problem) {
      setError(problem);
      return;
    }
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim(), showCountry }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !data.id) throw new Error(data.error || "couldn't send it.");
      rememberMine(data.id);
      window.dispatchEvent(new Event(LETTER_SENT_EVENT));
      setDraft("");
      setMode({ kind: "sent" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "couldn't send it.");
    } finally {
      setSending(false);
    }
  };

  const writeButton = (label: string) => (
    <Button
      className={cn("h-10 rounded-xl px-4 font-semibold", accentClassName)}
      onClick={() => {
        setError("");
        setMode({ kind: "writing" });
      }}
    >
      {label}
    </Button>
  );

  return (
    <section
      aria-label="Letters from strangers"
      className={cn(
        "w-full animate-[chat-card-in_380ms_cubic-bezier(0.2,0.9,0.3,1.2)] rounded-3xl border-2 border-foreground/10 bg-card p-5 text-left shadow-[0_4px_0_0] shadow-foreground/10 motion-reduce:animate-none",
        className
      )}
    >
      {mode.kind === "menu" && (
        <div className="space-y-3">
          <p className="text-lg font-semibold">
            {waiting ? "while you wait 💌" : "letters from strangers 💌"}
          </p>
          <p className="text-sm text-muted-foreground">
            read the newest letter a stranger left, or leave one for the next
            person.
            {waiting
              ? " you stay in line for a chat either way."
              : " no chat needed."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-10 rounded-xl" onClick={open}>
              open a letter
            </Button>
            {writeButton("write one")}
          </div>
        </div>
      )}

      {mode.kind === "loading" && (
        <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
          opening the mailbox…
        </div>
      )}

      {mode.kind === "reading" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {mode.letter.country
              ? `${countryFlag(mode.letter.country)} a stranger in ${countryName(mode.letter.country).toLowerCase()} left you this`
              : "🌍 a stranger left you this"}
          </p>
          <blockquote className="rounded-2xl border border-border bg-background p-4 text-[16px] leading-7 whitespace-pre-wrap break-words">
            {mode.letter.body}
          </blockquote>
          <p className="text-xs text-muted-foreground">
            the newest letter in the mailbox.
          </p>
          {writeButton("leave one for the next stranger")}
        </div>
      )}

      {mode.kind === "empty" && (
        <div className="space-y-3">
          <p className="text-lg font-semibold">the mailbox is empty 📭</p>
          <p className="text-sm text-muted-foreground">
            be the first to leave one. the next stranger will read it.
          </p>
          {writeButton("write one")}
        </div>
      )}

      {mode.kind === "writing" && (
        <div className="space-y-3">
          <p className="text-lg font-semibold">leave one for the next stranger</p>
          <p className="text-sm text-muted-foreground">
            a feeling, a little motivation, anything you&apos;d want to hear
            today.
          </p>
          <textarea
            value={draft}
            maxLength={LETTER_MAX_LENGTH}
            rows={4}
            autoFocus
            aria-label="Your letter"
            placeholder="for someone having a rough day…"
            onChange={(e) => {
              setDraft(e.target.value);
              setError("");
            }}
            className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>
              no links, @handles or contact info. strangers who open the
              mailbox will read it.{" "}
              {showCountry ? "only your country is shown." : "your country stays hidden."}
            </span>
            <span className="tabular-nums">
              {draft.length}/{LETTER_MAX_LENGTH}
            </span>
          </div>
          <Button
            className={cn("h-10 w-full rounded-xl font-semibold", accentClassName)}
            disabled={sending || !draft.trim()}
            onClick={send}
          >
            {sending && <LoaderCircle className="animate-spin motion-reduce:animate-none" />}
            send it to a stranger
          </Button>
        </div>
      )}

      {mode.kind === "sent" && (
        <div className="space-y-2">
          <p className="text-lg font-semibold">sent ✉️</p>
          <p className="text-sm text-muted-foreground">
            the next strangers to open the mailbox will read it.
            {waiting && " you're still in line for a chat."}
          </p>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </section>
  );
}
