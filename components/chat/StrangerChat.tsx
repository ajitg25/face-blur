"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Dices,
  Eye,
  Flag,
  MessageSquareHeart,
  ImagePlus,
  SendHorizontal,
  SkipForward,
} from "lucide-react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { countryFlag, countryName } from "@/lib/chat/country";
import { CHAT_MASKS } from "@/lib/chat/masks";
import { areLettersEnabled } from "@/lib/chat/flag";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat/messages";
import { cn } from "@/lib/utils";

import { ChatBackdrop } from "./ChatBackdrop";
import { CameraCapture } from "./CameraCapture";
import { EmojiPicker } from "./EmojiPicker";
import { ImageShareDialog } from "./ImageShareDialog";
import { LettersCard } from "./LettersCard";
import { LettersCount } from "./LettersCount";
import { OnlineBadge } from "./OnlineBadge";
import { useStrangerChat, type SendResult } from "./useStrangerChat";

/** Where "feedback" goes: the creator's X profile. */
const CREATOR_X_URL = "https://x.com/unfiltered_ajit";
const BELT_URL = "https://thebelt.lol/";

/** The one accent colour of the chat: acid lime with dark ink on top. */
const LIME =
  "bg-[oklch(0.9_0.21_128)] text-[oklch(0.24_0.05_135)] hover:bg-[oklch(0.86_0.21_128)]";

const SEND_ERRORS: Record<Exclude<SendResult, { ok: true }>["reason"], string> =
  {
    empty: "",
    "too-long": `keep it under ${MAX_MESSAGE_LENGTH} characters.`,
    link: "links get blocked here. keeps everyone safe.",
    "too-fast": "slow down a sec.",
    offline: "you're not connected to anyone.",
  };

const RULES = [
  ["🫶", "be nice. hit report if they're not."],
  ["🔗", "links get blocked, so no sketchy redirects."],
  ["🤫", "don't drop your @, number or location."],
] as const;

/** Spins through masks while searching. Still for reduced motion. */
function MaskSlot() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % CHAT_MASKS.length), 140);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="grid size-24 place-items-center rounded-3xl border-2 border-foreground/10 bg-card text-6xl shadow-[0_4px_0_0] shadow-foreground/10">
      {CHAT_MASKS[i]}
    </span>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex gap-0.5 align-middle">
      {[0, 150, 300].map((d) => (
        <span
          key={d}
          className="size-1.5 animate-bounce rounded-full bg-muted-foreground motion-reduce:animate-none"
          style={{ animationDelay: `${d}ms` }}
        />
      ))}
    </span>
  );
}

export function StrangerChat() {
  const chat = useStrangerChat();
  const [agreed, setAgreed] = useState(false);
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState("");
  const [confirmNext, setConfirmNext] = useState(false);
  const [pickedPhoto, setPickedPhoto] = useState<{
    file: File;
    key: number;
  } | null>(null);
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [cameraKey, setCameraKey] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const inConversation = chat.status === "chatting" || chat.status === "ended";
  const me = chat.myMask ?? "🎭";
  const them = chat.partnerMask ?? "🎭";

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chat.messages, chat.strangerTyping]);

  useEffect(() => {
    if (chat.status === "chatting") inputRef.current?.focus();
  }, [chat.status]);

  const send = () => {
    const result = chat.sendMessage(draft);
    if (result.ok) {
      setDraft("");
      setSendError("");
    } else {
      setSendError(SEND_ERRORS[result.reason]);
    }
  };

  /** Put an emoji at the cursor (or replace the selection), keep typing. */
  const insertEmoji = (emoji: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? draft.length;
    const end = el?.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + emoji + draft.slice(end);
    if (next.length > MAX_MESSAGE_LENGTH) return;
    setDraft(next);
    setSendError("");
    chat.notifyTyping();
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const caret = start + emoji.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const sendPhoto = async (dataUrl: string): Promise<string | null> => {
    const result = await chat.sendImage(dataUrl);
    if (result.ok) return null;
    if (result.reason === "too-fast")
      return "one pic every 5 seconds. try again in a sec.";
    if (result.reason === "offline") return "they're gone, so it wasn't sent.";
    return "couldn't send that one. try another pic.";
  };

  const skipLabel =
    chat.status === "ended" ? "new chat" : confirmNext ? "u sure?" : "skip";

  const onNext = () => {
    if (chat.status !== "chatting" || confirmNext) {
      setConfirmNext(false);
      chat.findStranger();
    } else {
      setConfirmNext(true);
    }
  };

  return (
    <div className="relative isolate flex h-dvh flex-col">
      <ChatBackdrop quiet={inConversation} />

      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/80 px-3 backdrop-blur-md sm:px-5">
        <Link
          href="/"
          className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo size="sm" />
        </Link>

        {inConversation && (
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <span className="text-xl leading-none">{me}</span>
            <span className="text-muted-foreground">you</span>
            <span className="px-1 text-muted-foreground">×</span>
            <span className="text-muted-foreground">them</span>
            <span className="text-xl leading-none">{them}</span>
            {chat.partnerCountry && (
              <span
                className="text-xl leading-none"
                title={
                  chat.partnerCountry === "hidden"
                    ? "they keep their country hidden"
                    : `from ${countryName(chat.partnerCountry)}`
                }
                aria-label={
                  chat.partnerCountry === "hidden"
                    ? "Country hidden"
                    : `From ${countryName(chat.partnerCountry)}`
                }
              >
                {chat.partnerCountry === "hidden"
                  ? "🌍"
                  : countryFlag(chat.partnerCountry)}
              </span>
            )}
          </p>
        )}

        <div className="flex items-center gap-1.5">
          {areLettersEnabled() && !inConversation && (
            <span className="mr-1">
              <LettersCount />
            </span>
          )}
          {chat.status === "chatting" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={chat.reportStranger}
              className="text-muted-foreground"
              aria-label="Report"
            >
              <Flag />
              <span className="hidden sm:inline">report</span>
            </Button>
          )}
          <a
            href={BELT_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="paid partnerships between creators and brands"
            className="hidden h-7 items-center gap-1 rounded-[min(var(--radius-md),12px)] bg-yellow-300 px-2.5 text-[0.8rem] font-semibold text-yellow-950 transition-colors outline-none hover:bg-yellow-200 focus-visible:ring-3 focus-visible:ring-ring/50 sm:inline-flex [&_svg]:size-3.5"
          >
            the belt
            <ArrowUpRight />
          </a>
          <a
            href={CREATOR_X_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Send feedback to the creator on X"
            title="tell the creator what you think"
            className="inline-flex h-7 items-center gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-3.5"
          >
            <MessageSquareHeart />
            <span className="hidden sm:inline">feedback</span>
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col">
        {chat.status === "idle" || chat.status === "error" ? (
          <div className="flex flex-1 flex-col justify-center px-4 py-8">
            <div className="animate-[chat-card-in_380ms_cubic-bezier(0.2,0.9,0.3,1.2)] space-y-6 rounded-3xl border-2 border-foreground/10 bg-card/90 p-6 motion-reduce:animate-none shadow-[0_6px_0_0] shadow-foreground/10 backdrop-blur-sm sm:p-8">
              <div className="flex items-center gap-4">
                <span className="grid size-20 shrink-0 -rotate-6 place-items-center rounded-3xl border-2 border-foreground/10 bg-background text-5xl">
                  {me}
                </span>
                <div className="space-y-1.5">
                  <p className="text-sm text-muted-foreground">
                    your mask for tonight
                  </p>
                  <Button variant="outline" size="sm" onClick={chat.rerollMask}>
                    <Dices />
                    reroll
                  </Button>
                </div>
              </div>

              {chat.myCountry && (
                <label className="flex w-fit items-center gap-3 rounded-xl border border-border bg-background/60 px-3 py-2 text-[15px]">
                  <Switch
                    checked={chat.showCountry}
                    onCheckedChange={(v) => chat.setShowCountry(v === true)}
                  />
                  <span>
                    show my country{" "}
                    <span className="text-lg leading-none">
                      {chat.showCountry ? countryFlag(chat.myCountry) : "🌍"}
                    </span>{" "}
                    <span className="text-muted-foreground">
                      {chat.showCountry
                        ? countryName(chat.myCountry).toLowerCase()
                        : "hidden"}
                    </span>
                  </span>
                </label>
              )}

              <div className="space-y-3">
                <h1 className="text-[2.1rem] leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">
                  talk to a stranger.
                  <br />
                  keep your mask on.
                </h1>
                <p className="max-w-[60ch] text-[15px] text-muted-foreground">
                  one random person, one chat. no sign up, no names. messages
                  are passed along live and never stored.
                </p>
              </div>

              <ul className="space-y-2 text-[15px]">
                {RULES.map(([icon, text]) => (
                  <li key={text} className="flex gap-2.5">
                    <span aria-hidden>{icon}</span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-2xl border-2 border-dashed border-foreground/15 bg-background/60 p-4 text-[14px] leading-6">
                <p className="font-semibold">
                  🔒 we don&apos;t store your chats or any data
                </p>
                <p className="mt-1 text-muted-foreground">
                  it all happens in your browser. no chats, pics or names are
                  saved anywhere: messages pass through live and vanish when the
                  chat ends.
                  {areLettersEnabled() &&
                    " the only exception is a letter you choose to leave for strangers. letters are kept and shown to whoever opens the mailbox."}
                </p>
                <p className="mt-3 font-semibold">
                  🫵 your chat, your responsibility
                </p>
                <p className="mt-1 text-muted-foreground">
                  the stranger can screenshot anything you send, so only share
                  what you&apos;re ok with.
                </p>
              </div>

              <label className="flex items-start gap-3 text-[15px]">
                <Checkbox
                  checked={agreed}
                  onCheckedChange={(v) => setAgreed(v === true)}
                  className="mt-1"
                />
                <span>
                  i&apos;m 18+ and i&apos;ll treat strangers with respect.
                </span>
              </label>

              {chat.error && (
                <p className="text-sm text-destructive">{chat.error}</p>
              )}

              <Button
                size="lg"
                className={cn(
                  "h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-7",
                  LIME,
                )}
                disabled={!agreed}
                onClick={chat.findStranger}
              >
                find a stranger
                <ArrowRight />
              </Button>
              <OnlineBadge className="ml-0.5" />
            </div>
            {areLettersEnabled() && (
              <LettersCard
                waiting={false}
                showCountry={chat.showCountry}
                accentClassName={LIME}
                className="mt-4"
              />
            )}
          </div>
        ) : chat.status === "searching" || chat.status === "connecting" ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 overflow-y-auto px-5 py-6 text-center">
            <OnlineBadge />
            <MaskSlot />
            <div className="space-y-1">
              <p className="text-xl font-semibold">
                {chat.status === "searching"
                  ? "finding your stranger…"
                  : "found someone. connecting…"}
              </p>
              {chat.status === "searching" && (
                <p className="text-sm text-muted-foreground">
                  {chat.waitingCount <= 1
                    ? "you're first in line. hang tight."
                    : `${chat.waitingCount} people in the queue`}
                </p>
              )}
            </div>
            <Button
              variant="outline"
              className="bg-background"
              onClick={chat.cancelSearch}
            >
              cancel
            </Button>
            {chat.status === "searching" && areLettersEnabled() && (
              <LettersCard
                waiting
                showCountry={chat.showCountry}
                accentClassName={LIME}
                className="mt-2 max-w-sm"
              />
            )}
          </div>
        ) : null}

        {inConversation && (
          <>
            <div
              ref={listRef}
              className="flex-1 space-y-2 overflow-y-auto px-4 py-5"
              aria-live="polite"
            >
              {chat.messages.map((m) =>
                m.from === "system" ? (
                  <p key={m.id} className="py-2 text-center">
                    <span className="inline-block rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground">
                      {m.text}
                    </span>
                  </p>
                ) : (
                  <div
                    key={m.id}
                    className={cn(
                      "flex items-end gap-2",
                      m.from === "me" ? "justify-end" : "justify-start",
                    )}
                  >
                    {m.from === "stranger" && (
                      <span aria-hidden className="text-2xl leading-none">
                        {them}
                      </span>
                    )}
                    {m.image ? (
                      <div
                        className={cn(
                          "relative max-w-[70%] overflow-hidden rounded-2xl border border-border bg-card sm:max-w-[300px]",
                          m.from === "me" ? "rounded-br-md" : "rounded-bl-md",
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- in-memory data URL */}
                        <img
                          src={m.image}
                          alt={
                            m.from === "me"
                              ? "Photo you sent, faces masked"
                              : "Photo from stranger"
                          }
                          className={cn(
                            "block max-h-80 w-full object-cover transition-[filter] duration-200",
                            m.from === "stranger" &&
                              !revealed.has(m.id) &&
                              "scale-110 blur-2xl",
                          )}
                        />
                        {m.from === "stranger" && !revealed.has(m.id) && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealed((prev) => new Set(prev).add(m.id))
                            }
                            className="absolute inset-0 grid place-items-center bg-black/20 text-sm font-medium text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            <span className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5">
                              <Eye className="size-4" />
                              tap to view
                            </span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <p
                        className={cn(
                          "max-w-[78%] rounded-2xl px-3.5 py-2 text-[15px] whitespace-pre-wrap break-words",
                          m.from === "me"
                            ? cn("rounded-br-md", LIME)
                            : "rounded-bl-md border border-border bg-card text-foreground",
                        )}
                      >
                        <span className="sr-only">
                          {m.from === "me" ? "You: " : "Stranger: "}
                        </span>
                        {m.text}
                      </p>
                    )}
                  </div>
                ),
              )}
              {chat.strangerTyping && (
                <div className="flex items-end gap-2">
                  <span aria-hidden className="text-2xl leading-none">
                    {them}
                  </span>
                  <span className="rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5">
                    <span className="sr-only">Stranger is typing…</span>
                    <TypingDots />
                  </span>
                </div>
              )}
            </div>

            <div className="border-t border-border bg-background/85 p-3 backdrop-blur-md">
              {sendError && (
                <p className="pb-2 text-xs text-destructive">{sendError}</p>
              )}
              <div className="flex items-end gap-1.5 sm:gap-2">
                <Button
                  variant={confirmNext ? "destructive" : "outline"}
                  className={cn(
                    "h-10 shrink-0 rounded-xl",
                    // phones: plain "skip" is icon-only so the textbox has room
                    skipLabel === "skip" && "max-sm:w-10 max-sm:px-0",
                  )}
                  onClick={onNext}
                >
                  <SkipForward />
                  <span
                    className={cn(skipLabel === "skip" && "max-sm:sr-only")}
                  >
                    {skipLabel}
                  </span>
                </Button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) setPickedPhoto({ file, key: Date.now() });
                  }}
                />
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="size-10 shrink-0 rounded-xl"
                  aria-label="Share a photo (faces get masked)"
                  title="share a pic, faces get masked"
                  disabled={chat.status !== "chatting"}
                  onClick={() => photoInputRef.current?.click()}
                >
                  <ImagePlus />
                </Button>
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="size-10 shrink-0 rounded-xl"
                  aria-label="Take a selfie (your face gets masked)"
                  title="snap a selfie, your face gets masked"
                  disabled={chat.status !== "chatting"}
                  onClick={() => setCameraKey(Date.now())}
                >
                  <Camera />
                </Button>
                <div className="relative flex min-w-0 flex-1">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={draft}
                    maxLength={MAX_MESSAGE_LENGTH}
                    disabled={chat.status !== "chatting"}
                    placeholder={
                      chat.status === "chatting"
                        ? "say something…"
                        : "chat ended"
                    }
                    aria-label="Message"
                    onChange={(e) => {
                      setDraft(e.target.value);
                      setSendError("");
                      if (e.target.value) chat.notifyTyping();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    className="field-sizing-content max-h-32 min-h-10 w-full resize-none rounded-xl border border-input bg-card py-2 pr-10 pl-3 text-[15px] placeholder:whitespace-nowrap outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                  />
                  <div className="absolute right-1 bottom-1">
                    <EmojiPicker
                      disabled={chat.status !== "chatting"}
                      onPick={insertEmoji}
                    />
                  </div>
                </div>
                <Button
                  className={cn("size-10 shrink-0 rounded-xl", LIME)}
                  aria-label="Send"
                  disabled={chat.status !== "chatting" || !draft.trim()}
                  onClick={send}
                >
                  <SendHorizontal />
                </Button>
              </div>
            </div>
          </>
        )}
      </main>

      <CameraCapture
        key={cameraKey ?? "closed"}
        open={cameraKey !== null}
        onClose={() => setCameraKey(null)}
        onCapture={(file) => {
          setCameraKey(null);
          setPickedPhoto({ file, key: Date.now() });
        }}
      />

      <ImageShareDialog
        key={pickedPhoto?.key ?? "none"}
        file={pickedPhoto?.file ?? null}
        defaultEmoji={me}
        accentClassName={LIME}
        onClose={() => setPickedPhoto(null)}
        onSend={sendPhoto}
      />
    </div>
  );
}
