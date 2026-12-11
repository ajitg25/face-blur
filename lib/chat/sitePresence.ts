import { useSyncExternalStore } from "react";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

import { CHANNEL_PREFIX } from "@/lib/chat/channels";
import { isChatEnabled } from "@/lib/chat/flag";

/**
 * Site-wide "who's online" count. Every open tab joins one Supabase
 * Realtime presence channel with a random key and no other data, so the
 * count is just the number of open tabs right now. Nothing is stored.
 *
 * It starts after the page is idle and loads the Supabase client lazily,
 * so it never slows down the first paint. The chat page shares the same
 * client, so it adds no extra connection there.
 */

const CHANNEL = `${CHANNEL_PREFIX}-site`;

let count: number | null = null;
let channel: RealtimeChannel | null = null;
let client: SupabaseClient | null = null;
let starting = false;
const listeners = new Set<() => void>();

function emit(next: number | null) {
  count = next;
  listeners.forEach((l) => l());
}

async function connect() {
  if (channel || starting) return;
  starting = true;
  try {
    const { getChatClient } = await import("@/lib/chat/supabase");
    client = getChatClient();
    const ch = client.channel(CHANNEL, {
      config: { presence: { key: crypto.randomUUID() } },
    });
    ch.on("presence", { event: "sync" }, () => {
      emit(Object.keys(ch.presenceState()).length);
    });
    ch.subscribe((state) => {
      if (state === "SUBSCRIBED") void ch.track({});
    });
    channel = ch;
  } catch {
    // Chat not configured or offline: the badge just stays hidden.
  } finally {
    starting = false;
  }
}

function disconnect() {
  if (channel && client) void client.removeChannel(channel);
  channel = null;
  emit(null);
}

let started = false;

/** Call once per page load (from the root layout). Safe to call again. */
export function startSitePresence() {
  if (started || typeof window === "undefined" || !isChatEnabled()) return;
  started = true;

  // Safari has no requestIdleCallback.
  const schedule = (fn: () => void) => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(fn, { timeout: 4000 });
    } else {
      setTimeout(fn, 1500);
    }
  };

  schedule(() => void connect());

  // Leave right away when the tab goes, and come back if the browser
  // restores this page from its back/forward cache.
  window.addEventListener("pagehide", disconnect);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) void connect();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Number of tabs on the site right now, or null before it's known. */
export function useOnlineCount(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => count,
    () => null
  );
}
