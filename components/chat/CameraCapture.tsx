"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { LoaderCircle, SwitchCamera, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Facing = "user" | "environment";

interface CameraCaptureProps {
  open: boolean;
  onClose: () => void;
  /** Called with the raw snapshot; it then goes through the masking preview. */
  onCapture: (file: File) => void;
}

function cameraErrorMessage(err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "camera's blocked. allow it in your browser's site settings and try again.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "no camera found on this device.";
  }
  if (name === "NotReadableError") {
    return "your camera is busy in another app. close it and try again.";
  }
  return "couldn't start the camera.";
}

/**
 * Selfie camera. Nothing is sent from here: the snapshot is handed to the
 * same face-masking preview as a picked photo, so the stranger only ever
 * gets the masked version after you approve it.
 */
export function CameraCapture({ open, onClose, onCapture }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<Facing>("user");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [canFlip, setCanFlip] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const stop = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };

    void (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("this browser can't open the camera. try picking a photo instead.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: facing,
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stop();
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        setError("");
        setReady(true);
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) {
          setCanFlip(devices.filter((d) => d.kind === "videoinput").length > 1);
        }
      } catch (err) {
        if (!cancelled) setError(cameraErrorMessage(err));
      }
    })();

    return () => {
      cancelled = true;
      stop();
    };
  }, [open, facing]);

  const mirrored = facing === "user";

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Save the selfie the way it looked on screen.
    if (mirrored) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        onCapture(new File([blob], "selfie.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92
    );
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[92dvh] w-[min(28rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-3xl border-2 border-foreground/10 bg-card p-5 shadow-[0_6px_0_0] shadow-foreground/10 transition-[opacity,scale] duration-200 outline-none data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
          <div className="space-y-1">
            <Dialog.Title className="text-lg font-semibold">
              snap a pic
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground">
              your face gets masked before anything is sent. you&apos;ll see it
              first.
            </Dialog.Description>
          </div>

          <div className="relative grid aspect-[3/4] max-h-[56dvh] place-items-center overflow-hidden rounded-2xl bg-black sm:aspect-[4/3]">
            <video
              ref={videoRef}
              muted
              playsInline
              aria-label="Camera preview"
              className={cn(
                "h-full w-full object-cover",
                mirrored && "-scale-x-100",
                (!ready || error) && "invisible"
              )}
            />
            {!ready && !error && (
              <LoaderCircle className="absolute size-7 animate-spin text-white/80 motion-reduce:animate-none" />
            )}
            {error && (
              <div className="absolute inset-0 flex items-center gap-2.5 p-6 text-sm text-white">
                <TriangleAlert className="size-5 shrink-0 text-amber-400" />
                <p>{error}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 items-center">
            <Dialog.Close
              render={
                <Button variant="outline" className="h-10 justify-self-start rounded-xl" />
              }
            >
              cancel
            </Dialog.Close>
            <button
              type="button"
              onClick={capture}
              disabled={!ready || !!error}
              aria-label="Take photo"
              className="size-16 justify-self-center rounded-full border-4 border-foreground/15 bg-[oklch(0.9_0.21_128)] shadow-[0_3px_0_0] shadow-foreground/15 transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 disabled:opacity-40"
            />
            {canFlip ? (
              <Button
                variant="outline"
                size="icon-lg"
                className="size-10 justify-self-end rounded-xl"
                aria-label="Switch camera"
                onClick={() => {
                  setReady(false);
                  setFacing((f) => (f === "user" ? "environment" : "user"));
                }}
              >
                <SwitchCamera />
              </Button>
            ) : (
              <span />
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
