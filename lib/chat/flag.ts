/**
 * Stranger chat is on unless CHAT_ENABLED is "false". The value is inlined
 * at build time (see next.config.ts), so it works in server and client
 * components alike, and changing it needs a redeploy.
 */
export function isChatEnabled(): boolean {
  return process.env.CHAT_ENABLED !== "false";
}
