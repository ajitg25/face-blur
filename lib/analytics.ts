import { sendGAEvent } from "@next/third-parties/google";

type AnalyticsParams = Record<string, string | number | boolean>;

/**
 * Send an anonymous Google Analytics 4 event when GA has been initialized by the layout.
 * Never include filenames, image URLs, dimensions, or any photo data.
 */
export function trackEvent(
  eventName: string,
  params?: AnalyticsParams
): void {
  if (typeof window === "undefined") return;
  const win = window as Window & { dataLayer?: unknown[] };
  if (!Array.isArray(win.dataLayer)) return;

  try {
    sendGAEvent("event", eventName, params ?? {});
  } catch {
    // Analytics should never interrupt image editing or exporting.
  }
}
