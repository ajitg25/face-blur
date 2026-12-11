"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { LoaderCircle, Plus, SendHorizontal, TriangleAlert, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  emojiRectFraction,
  prepareChatImage,
  renderChatImage,
  type PreparedChatImage,
} from "@/lib/chat/chatImage";
import { CHAT_MASKS } from "@/lib/chat/masks";
import { cn } from "@/lib/utils";

type Stage =
  | { kind: "scanning" }
  | { kind: "ready"; prepared: PreparedChatImage; preview: string }
  | { kind: "error"; message: string };

interface ImageShareDialogProps {
  /** The photo the person picked, or null when closed. */
  file: File | null;
  /** Emoji used for faces by default (the sender's chat mask). */
  defaultEmoji: string;
  accentClassName: string;
  onClose: () => void;
  /** Sends the masked JPEG; resolves to an error message or null on success. */
  onSend: (dataUrl: string) => Promise<string | null>;
}

/**
 * Masks every face in a photo on this device, shows the result, and only
 * sends it once the person approves. The original never leaves the browser.
 */
export function ImageShareDialog({
  file,
  defaultEmoji,
  accentClassName,
  onClose,
  onSend,
}: ImageShareDialogProps) {
  const [stage, setStage] = useState<Stage>({ kind: "scanning" });
  const [emoji, setEmoji] = useState(defaultEmoji);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  /** Face indexes the sender chose to leave unmasked. */
  const [unmasked, setUnmasked] = useState<ReadonlySet<number>>(() => new Set());
  const preparedRef = useRef<PreparedChatImage | null>(null);

  // Scan the photo whenever a new file comes in.
  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    void (async () => {
      try {
        const prepared = await prepareChatImage(file);
        if (cancelled) {
          prepared.release();
          return;
        }
        preparedRef.current = prepared;
        setStage({
          kind: "ready",
          prepared,
          preview: renderChatImage(prepared, defaultEmoji),
        });
      } catch (err) {
        if (cancelled) return;
        setStage({
          kind: "error",
          message:
            err instanceof Error && err.message
              ? err.message
              : "Couldn't scan this photo for faces.",
        });
      }
    })();
    return () => {
      cancelled = true;
      preparedRef.current?.release();
      preparedRef.current = null;
    };
  }, [file, defaultEmoji]);

  const redraw = (nextEmoji: string, nextUnmasked: ReadonlySet<number>) => {
    if (stage.kind !== "ready") return;
    try {
      setStage({
        ...stage,
        preview: renderChatImage(stage.prepared, nextEmoji, nextUnmasked),
      });
    } catch (err) {
      setStage({
        kind: "error",
        message: err instanceof Error ? err.message : "Couldn't redraw the photo.",
      });
    }
  };

  const pickEmoji = (next: string) => {
    if (next === emoji) return;
    setEmoji(next);
    redraw(next, unmasked);
  };

  const toggleFace = (index: number) => {
    const next = new Set(unmasked);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setUnmasked(next);
    redraw(emoji, next);
  };

  const send = async () => {
    if (stage.kind !== "ready" || sending) return;
    setSending(true);
    setSendError("");
    const error = await onSend(stage.preview);
    setSending(false);
    if (error) setSendError(error);
    else onClose();
  };

  const faceCount = stage.kind === "ready" ? stage.prepared.faces.length : 0;
  const maskedCount = faceCount - unmasked.size;

  return (
    <Dialog.Root
      open={file !== null}
      onOpenChange={(open) => {
        if (!open && !sending) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[92dvh] w-[min(28rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-3xl border-2 border-foreground/10 bg-card p-5 shadow-[0_6px_0_0] shadow-foreground/10 transition-[opacity,scale] duration-200 outline-none data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
          <div className="space-y-1">
            <Dialog.Title className="text-lg font-semibold">
              send this pic?
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground">
              faces get masked on your device. the original never leaves it.
            </Dialog.Description>
          </div>

          {stage.kind === "scanning" && (
            <div className="grid aspect-[4/3] place-items-center rounded-2xl border border-border bg-muted">
              <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle className="size-6 animate-spin motion-reduce:animate-none" />
                masking faces…
              </div>
            </div>
          )}

          {stage.kind === "error" && (
            <div className="flex gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
              <p>
                {stage.message} Nothing was sent.
              </p>
            </div>
          )}

          {stage.kind === "ready" && (
            <>
              <div className="grid place-items-center rounded-2xl border border-border bg-muted">
                {/* Sized to the image so face buttons line up with it. */}
                <div className="relative w-fit">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
                  <img
                    src={stage.preview}
                    alt="Preview of your photo with faces masked"
                    className="block max-h-[48dvh] w-auto max-w-full rounded-2xl"
                  />
                  {stage.prepared.faces.map((box, i) => {
                    const r = emojiRectFraction(
                      box,
                      stage.prepared.image.naturalWidth,
                      stage.prepared.image.naturalHeight
                    );
                    const off = unmasked.has(i);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleFace(i)}
                        aria-label={off ? `Mask face ${i + 1} again` : `Remove emoji from face ${i + 1}`}
                        aria-pressed={!off}
                        className={cn(
                          "absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white shadow-md outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                          off
                            ? "bg-foreground text-background"
                            : "bg-destructive text-white"
                        )}
                        style={{
                          left: `${Math.min(97, Math.max(3, (r.left + r.width * 0.85) * 100))}%`,
                          top: `${Math.min(97, Math.max(3, (r.top + r.height * 0.15) * 100))}%`,
                        }}
                      >
                        {off ? <Plus className="size-3.5" /> : <X className="size-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {faceCount > 0 ? (
                <p className="text-sm">
                  <span className="text-lg">{emoji}</span>{" "}
                  {maskedCount === faceCount
                    ? `covered ${faceCount === 1 ? "1 face" : `${faceCount} faces`}.`
                    : `covering ${maskedCount} of ${faceCount} faces.`}{" "}
                  {unmasked.size > 0
                    ? "tap ＋ to mask it again, or swap the mask:"
                    : "tap ✕ to remove one, or swap the mask:"}
                </p>
              ) : (
                <p className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  no faces found. check the preview: anything identifying will
                  be sent as is.
                </p>
              )}

              {unmasked.size > 0 && (
                <p className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  {unmasked.size === 1 ? "1 face" : `${unmasked.size} faces`} will
                  be visible to the stranger.
                </p>
              )}

              {faceCount > 0 && (
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  {CHAT_MASKS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => pickEmoji(m)}
                      aria-label={`Use ${m}`}
                      aria-pressed={m === emoji}
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-xl border-2 text-2xl transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        m === emoji
                          ? "border-foreground/60 bg-muted"
                          : "border-transparent hover:bg-muted"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {sendError && <p className="text-sm text-destructive">{sendError}</p>}

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              powered by maskit 🎭
            </span>
            <div className="flex gap-2">
              <Dialog.Close
                render={<Button variant="outline" className="h-10 rounded-xl" />}
                disabled={sending}
              >
                cancel
              </Dialog.Close>
              <Button
                className={cn("h-10 rounded-xl px-4 font-semibold", accentClassName)}
                disabled={stage.kind !== "ready" || sending}
                onClick={send}
              >
                {sending ? (
                  <LoaderCircle className="animate-spin motion-reduce:animate-none" />
                ) : (
                  <SendHorizontal />
                )}
                send it
              </Button>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
