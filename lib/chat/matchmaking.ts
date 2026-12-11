/**
 * Pure stranger-matching logic. Every client in the lobby runs the same
 * function on the same presence snapshot, so they all agree on the pairs
 * without a server deciding. If two clients briefly see different
 * snapshots, the invite/accept handshake in useStrangerChat sorts it out.
 */

import { CHANNEL_PREFIX } from "@/lib/chat/channels";

export interface LobbyEntry {
  id: string;
  /** ms epoch when this person started searching; older goes first. */
  joinedAt: number;
  /** Session ids this person reported. They are never paired again. */
  blocks: string[];
}

function isBlocked(a: LobbyEntry, b: LobbyEntry): boolean {
  return a.blocks.includes(b.id) || b.blocks.includes(a.id);
}

/** Greedy oldest-first pairing. Returns partner id for each matched id. */
export function computePairs(entries: LobbyEntry[]): Map<string, string> {
  const sorted = [...entries].sort(
    (a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id)
  );
  const pairs = new Map<string, string>();

  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    if (pairs.has(a.id)) continue;
    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j];
      if (pairs.has(b.id) || isBlocked(a, b)) continue;
      pairs.set(a.id, b.id);
      pairs.set(b.id, a.id);
      break;
    }
  }

  return pairs;
}

/** Same name on both sides regardless of who computes it. */
export function roomName(a: string, b: string): string {
  return a < b
    ? `${CHANNEL_PREFIX}-room:${a}:${b}`
    : `${CHANNEL_PREFIX}-room:${b}:${a}`;
}

/** Turn a Supabase presenceState() object into lobby entries. */
export function entriesFromPresence(
  state: Record<string, unknown[]>
): LobbyEntry[] {
  const entries: LobbyEntry[] = [];
  for (const metas of Object.values(state)) {
    const meta = metas[0] as Partial<LobbyEntry> | undefined;
    if (
      !meta ||
      typeof meta.id !== "string" ||
      typeof meta.joinedAt !== "number"
    ) {
      continue;
    }
    entries.push({
      id: meta.id,
      joinedAt: meta.joinedAt,
      blocks: Array.isArray(meta.blocks)
        ? meta.blocks.filter((x): x is string => typeof x === "string")
        : [],
    });
  }
  return entries;
}
