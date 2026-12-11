/**
 * Stranger chat is on unless CHAT_ENABLED is "false". The value is inlined
 * at build time (see next.config.ts), so it works in server and client
 * components alike, and changing it needs a redeploy.
 */
export function isChatEnabled(): boolean {
  return process.env.CHAT_ENABLED !== "false";
}

/**
 * Letters for the next stranger: on with chat, unless LETTERS_ENABLED is
 * "false". Where the server has no SUPABASE_SECRET_KEY (local dev, Vercel
 * previews) the letters UI hides itself, see LettersCard.
 */
export function areLettersEnabled(): boolean {
  return isChatEnabled() && process.env.LETTERS_ENABLED !== "false";
}
