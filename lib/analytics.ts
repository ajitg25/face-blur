import { sendGAEvent } from "@next/third-parties/google";

export const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";

type AnalyticsParams = Record<string, string | number | boolean>;

/**
 * Send an anonymous Google Analytics 4 event.
 * Never include filenames, image URLs, dimensions, or any photo data.
 */
export function trackEvent(
  eventName: string,
  params?: AnalyticsParams
): void {
  if (typeof window === "undefined" || !GA_MEASUREMENT_ID) return;

  try {
    sendGAEvent("event", eventName, params ?? {});
  } catch {
    // Analytics should never interrupt image editing or exporting.
  }
}
