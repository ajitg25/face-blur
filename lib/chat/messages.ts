export const MAX_MESSAGE_LENGTH = 500;
/** Minimum gap between two sent messages. */
export const MIN_SEND_INTERVAL_MS = 400;

const LINK_PATTERN =
  /(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(com|net|org|io|me|gg|ly|co|app|xyz|in|link|site)\b/gi;

export function containsLink(text: string): boolean {
  LINK_PATTERN.lastIndex = 0;
  return LINK_PATTERN.test(text);
}

/**
 * Clean a message that arrived from the other side. A modified client can
 * skip our send checks, so the receiver enforces the same rules.
 */
export function sanitizeIncoming(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.slice(0, MAX_MESSAGE_LENGTH).trim();
  if (!text) return null;
  return text.replace(LINK_PATTERN, "[link removed]");
}
