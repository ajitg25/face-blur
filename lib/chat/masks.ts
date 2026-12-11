/** Emoji masks people wear in stranger chat. One is picked per tab. */
export const CHAT_MASKS = [
  "😎", "👽", "🤖", "🐸", "🦊", "🐼", "👻", "🤡",
  "🥸", "🐙", "🦄", "🍄", "🐵", "🐱", "🌚", "🫠",
] as const;

export type ChatMask = (typeof CHAT_MASKS)[number];

export function isChatMask(value: unknown): value is ChatMask {
  return (
    typeof value === "string" && (CHAT_MASKS as readonly string[]).includes(value)
  );
}

export function randomMask(except?: string): ChatMask {
  const pool = CHAT_MASKS.filter((m) => m !== except);
  return pool[Math.floor(Math.random() * pool.length)];
}
