import { containsLink } from "@/lib/chat/messages";

/** Shared rules for "leave a letter for the next stranger". */
export const LETTER_MAX_LENGTH = 240;

const HANDLE = /(^|[\s(])@[\w.]{2,}/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
// 8+ digits, allowing spaces, dashes and dots between them (phone numbers).
const PHONE = /(?:\d[\s.-]?){8,}/;

/**
 * Returns a short reason the letter can't be sent, or null if it's fine.
 * Used on both the client (instant feedback) and the server (the real check).
 */
export function letterProblem(raw: string): string | null {
  const text = raw.trim();
  if (!text) return "write something first.";
  if (text.length > LETTER_MAX_LENGTH) {
    return `keep it under ${LETTER_MAX_LENGTH} characters.`;
  }
  if (containsLink(text)) return "no links in letters.";
  if (EMAIL.test(text) || HANDLE.test(text)) {
    return "no @handles or emails. keep it anonymous.";
  }
  if (PHONE.test(text)) return "no phone numbers. keep it anonymous.";
  return null;
}

export interface Letter {
  body: string;
  /** Two-letter country code, or null when the writer hid it. */
  country: string | null;
  createdAt: string;
}
