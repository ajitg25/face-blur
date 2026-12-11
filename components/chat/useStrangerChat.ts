"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";

import { trackEvent } from "@/lib/analytics";
import {
  computePairs,
  entriesFromPresence,
  roomName,
} from "@/lib/chat/matchmaking";
import {
  containsLink,
  MAX_MESSAGE_LENGTH,
  MIN_SEND_INTERVAL_MS,
  sanitizeIncoming,
} from "@/lib/chat/messages";
import {
  isValidIncomingImage,
  MAX_IMAGE_CHUNKS,
  IMAGE_CHUNK_CHARS,
  splitIntoChunks,
} from "@/lib/chat/chatImage";
import { isCountryCode } from "@/lib/chat/country";
import { isChatMask, randomMask, type ChatMask } from "@/lib/chat/masks";
import { CHANNEL_PREFIX } from "@/lib/chat/channels";
import { getChatClient } from "@/lib/chat/supabase";

const LOBBY_CHANNEL = `${CHANNEL_PREFIX}-lobby`;
/** How long to wait for the matched stranger to show up in the room. */
const NO_SHOW_TIMEOUT_MS = 8000;
/** How long an unanswered invite blocks sending another one. */
const INVITE_TIMEOUT_MS = 2500;
const TYPING_SEND_INTERVAL_MS = 2000;
const TYPING_DISPLAY_MS = 3500;
const MIN_IMAGE_INTERVAL_MS = 5000;
/** Drop a half-received photo if the rest never arrives. */
const IMAGE_ASSEMBLY_TIMEOUT_MS = 15000;

interface PartialImage {
  parts: string[];
  total: number;
  received: number;
  startedAt: number;
}

export type ChatStatus =
  | "idle"
  | "searching"
  | "connecting"
  | "chatting"
  | "ended"
  | "error";

export type EndReason = "partner-left" | "you-left" | "reported";

export interface ChatMessage {
  id: string;
  from: "me" | "stranger" | "system";
  text: string;
  /** JPEG data URL for photo messages (already face-masked by the sender). */
  image?: string;
  ts: number;
}

export type SendResult =
  | { ok: true }
  | { ok: false; reason: "empty" | "too-long" | "link" | "too-fast" | "offline" };

function newId(): string {
  return crypto.randomUUID();
}

/** Picked once per tab on the client; the server renders without a mask. */
const tabMask: ChatMask | null =
  typeof window === "undefined" ? null : randomMask();
const noopSubscribe = () => () => {};

function systemMessage(text: string): ChatMessage {
  return { id: newId(), from: "system", text, ts: Date.now() };
}

export function useStrangerChat() {
  const [status, setStatusState] = useState<ChatStatus>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [waitingCount, setWaitingCount] = useState(0);
  const [strangerTyping, setStrangerTyping] = useState(false);
  const [endReason, setEndReason] = useState<EndReason | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rolledMask, setRolledMask] = useState<ChatMask | null>(null);
  const [partnerMask, setPartnerMask] = useState<ChatMask | null>(null);
  /** This visitor's country code from /api/geo, or null if unknown. */
  const [myCountry, setMyCountry] = useState<string | null>(null);
  /** Whether to share myCountry with strangers (on by default). */
  const [showCountry, setShowCountry] = useState(true);
  /** "XX" code, "hidden" when they chose not to share, or null before match. */
  const [partnerCountry, setPartnerCountry] = useState<string | null>(null);
  const sharedCountryRef = useRef<string | null>(null);
  useEffect(() => {
    sharedCountryRef.current = showCountry ? myCountry : null;
  }, [showCountry, myCountry]);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/geo")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { country?: unknown } | null) => {
        if (!cancelled && isCountryCode(data?.country)) setMyCountry(data.country);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const initialMask = useSyncExternalStore(
    noopSubscribe,
    () => tabMask,
    () => null
  );
  const myMask = rolledMask ?? initialMask;
  const myMaskRef = useRef<ChatMask | null>(myMask);
  useEffect(() => {
    myMaskRef.current = myMask;
  }, [myMask]);

  const statusRef = useRef<ChatStatus>("idle");
  const myIdRef = useRef<string>("");
  const joinedAtRef = useRef(0);
  const blocksRef = useRef<string[]>([]);
  const partnerRef = useRef<string | null>(null);
  const lobbyRef = useRef<RealtimeChannel | null>(null);
  const roomRef = useRef<RealtimeChannel | null>(null);
  /** Bumped on every search/leave so callbacks from old channels are ignored. */
  const genRef = useRef(0);
  const noShowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSentAtRef = useRef(0);
  const lastTypingSentAtRef = useRef(0);
  const lastImageSentAtRef = useRef(0);
  const incomingImagesRef = useRef(new Map<string, PartialImage>());

  const setStatus = useCallback((next: ChatStatus) => {
    statusRef.current = next;
    setStatusState(next);
  }, []);

  const clearTimers = useCallback(() => {
    if (noShowTimerRef.current) clearTimeout(noShowTimerRef.current);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    noShowTimerRef.current = null;
    typingTimerRef.current = null;
  }, []);

  const leaveLobby = useCallback(() => {
    const lobby = lobbyRef.current;
    lobbyRef.current = null;
    if (!lobby) return;
    void lobby.untrack().catch(() => {});
    void getChatClient().removeChannel(lobby);
  }, []);

  const leaveRoom = useCallback((notifyPartner: boolean) => {
    const room = roomRef.current;
    roomRef.current = null;
    if (!room) return;
    if (notifyPartner) {
      void room
        .send({ type: "broadcast", event: "bye", payload: {} })
        .catch(() => {});
    }
    void getChatClient().removeChannel(room);
  }, []);

  const endChat = useCallback(
    (reason: EndReason) => {
      genRef.current += 1;
      clearTimers();
      leaveRoom(reason !== "partner-left");
      partnerRef.current = null;
      setStrangerTyping(false);
      setEndReason(reason);
      setStatus("ended");
      setMessages((prev) => [
        ...prev,
        systemMessage(
          reason === "partner-left"
            ? "they dipped. on to the next one."
            : reason === "reported"
              ? "reported. you won't get matched with them again."
              : "you left the chat."
        ),
      ]);
      trackEvent("chat_end", { reason });
    },
    [clearTimers, leaveRoom, setStatus]
  );

  // Declared with a ref so joinRoom and joinLobby can call each other.
  const joinLobbyRef = useRef<() => void>(() => {});

  const joinRoom = useCallback(
    (partnerId: string, gen: number) => {
      if (partnerRef.current) return;
      partnerRef.current = partnerId;
      leaveLobby();
      setStatus("connecting");

      const me = myIdRef.current;
      const room = getChatClient().channel(roomName(me, partnerId), {
        config: { presence: { key: me }, broadcast: { self: false } },
      });
      roomRef.current = room;

      room.on("presence", { event: "sync" }, () => {
        if (gen !== genRef.current) return;
        const state = room.presenceState();
        const present = Object.keys(state);
        const theirMeta = state[partnerId]?.[0] as
          | { mask?: unknown; country?: unknown }
          | undefined;
        if (isChatMask(theirMeta?.mask)) setPartnerMask(theirMeta.mask);
        if (theirMeta) {
          setPartnerCountry(
            isCountryCode(theirMeta.country) ? theirMeta.country : "hidden"
          );
        }
        if (statusRef.current === "connecting" && present.includes(partnerId)) {
          if (noShowTimerRef.current) clearTimeout(noShowTimerRef.current);
          noShowTimerRef.current = null;
          setStatus("chatting");
          setMessages([
            systemMessage(
              "matched! you're both masked. nothing here is stored, it all stays in your browser. say hi 👋"
            ),
          ]);
          trackEvent("chat_matched");
        }
      });

      room.on("presence", { event: "leave" }, ({ key }) => {
        if (gen !== genRef.current) return;
        if (key === partnerId && statusRef.current === "chatting") {
          endChat("partner-left");
        }
      });

      room.on("broadcast", { event: "msg" }, ({ payload }) => {
        if (gen !== genRef.current || statusRef.current !== "chatting") return;
        const text = sanitizeIncoming(payload?.text);
        if (!text) return;
        setStrangerTyping(false);
        setMessages((prev) => [
          ...prev,
          { id: newId(), from: "stranger", text, ts: Date.now() },
        ]);
      });

      incomingImagesRef.current.clear();
      room.on("broadcast", { event: "img" }, ({ payload }) => {
        if (gen !== genRef.current || statusRef.current !== "chatting") return;
        const { id, i, n, d } = (payload ?? {}) as Record<string, unknown>;
        if (
          typeof id !== "string" ||
          id.length > 64 ||
          typeof d !== "string" ||
          d.length > IMAGE_CHUNK_CHARS ||
          !Number.isInteger(i) ||
          !Number.isInteger(n) ||
          (n as number) < 1 ||
          (n as number) > MAX_IMAGE_CHUNKS ||
          (i as number) < 0 ||
          (i as number) >= (n as number)
        ) {
          return;
        }
        const pending = incomingImagesRef.current;
        const now = Date.now();
        for (const [key, value] of pending) {
          if (now - value.startedAt > IMAGE_ASSEMBLY_TIMEOUT_MS) pending.delete(key);
        }
        let entry = pending.get(id);
        if (!entry) {
          if (pending.size >= 3) return;
          entry = {
            parts: new Array(n as number).fill(""),
            total: n as number,
            received: 0,
            startedAt: now,
          };
          pending.set(id, entry);
        }
        if (entry.total !== n || entry.parts[i as number]) return;
        entry.parts[i as number] = d;
        entry.received += 1;
        if (entry.received < entry.total) return;
        pending.delete(id);
        const dataUrl = entry.parts.join("");
        if (!isValidIncomingImage(dataUrl)) return;
        setStrangerTyping(false);
        setMessages((prev) => [
          ...prev,
          { id: newId(), from: "stranger", text: "", image: dataUrl, ts: now },
        ]);
      });

      room.on("broadcast", { event: "typing" }, () => {
        if (gen !== genRef.current || statusRef.current !== "chatting") return;
        setStrangerTyping(true);
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(
          () => setStrangerTyping(false),
          TYPING_DISPLAY_MS
        );
      });

      room.on("broadcast", { event: "bye" }, () => {
        if (gen !== genRef.current) return;
        if (
          statusRef.current === "chatting" ||
          statusRef.current === "connecting"
        ) {
          endChat("partner-left");
        }
      });

      room.subscribe((state) => {
        if (gen !== genRef.current) return;
        if (state === "SUBSCRIBED") {
          void room.track({
            id: me,
            mask: myMaskRef.current,
            country: sharedCountryRef.current,
          });
        }
      });

      // The stranger may have matched someone else from a slightly different
      // lobby snapshot. If they never arrive, go back to the lobby.
      noShowTimerRef.current = setTimeout(() => {
        if (gen !== genRef.current || statusRef.current !== "connecting") return;
        leaveRoom(false);
        partnerRef.current = null;
        joinLobbyRef.current();
      }, NO_SHOW_TIMEOUT_MS);
    },
    [endChat, leaveLobby, leaveRoom, setStatus]
  );

  const joinLobby = useCallback(() => {
    const gen = ++genRef.current;
    const me = myIdRef.current;
    setStatus("searching");

    let lobby: RealtimeChannel;
    try {
      lobby = getChatClient().channel(LOBBY_CHANNEL, {
        config: { presence: { key: me }, broadcast: { self: false } },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat is unavailable.");
      setStatus("error");
      return;
    }
    lobbyRef.current = lobby;

    // Presence snapshots can differ between clients for a moment, so a match
    // is a handshake: the older of the pair invites, the other accepts, and
    // only then do both move to the room.
    let pendingInvite: { to: string; at: number } | null = null;
    const isLive = () =>
      gen === genRef.current && statusRef.current === "searching";

    const evaluate = () => {
      if (!isLive()) return;
      const entries = entriesFromPresence(lobby.presenceState());
      setWaitingCount(entries.length);
      if (!entries.some((e) => e.id === me)) return;
      if (pendingInvite && Date.now() - pendingInvite.at < INVITE_TIMEOUT_MS) {
        return;
      }
      pendingInvite = null;
      const partner = computePairs(entries).get(me);
      if (!partner) return;
      const mine = entries.find((e) => e.id === me)!;
      const theirs = entries.find((e) => e.id === partner)!;
      const iAmOlder =
        mine.joinedAt < theirs.joinedAt ||
        (mine.joinedAt === theirs.joinedAt && me < partner);
      if (!iAmOlder) return;
      pendingInvite = { to: partner, at: Date.now() };
      void lobby
        .send({
          type: "broadcast",
          event: "invite",
          payload: { from: me, to: partner },
        })
        .catch(() => {});
    };

    lobby.on("presence", { event: "sync" }, evaluate);

    lobby.on("broadcast", { event: "invite" }, ({ payload }) => {
      if (!isLive() || payload?.to !== me) return;
      const from = payload?.from;
      if (typeof from !== "string" || blocksRef.current.includes(from)) return;
      // Busy inviting someone else; they'll time out and retry.
      if (pendingInvite && pendingInvite.to !== from) return;
      void lobby
        .send({
          type: "broadcast",
          event: "accept",
          payload: { from: me, to: from },
        })
        .catch(() => {});
      joinRoom(from, gen);
    });

    lobby.on("broadcast", { event: "accept" }, ({ payload }) => {
      if (!isLive() || payload?.to !== me) return;
      if (!pendingInvite || payload?.from !== pendingInvite.to) return;
      joinRoom(pendingInvite.to, gen);
    });

    // Presence only fires on changes; re-check so failed invites retry.
    const retry = setInterval(() => {
      if (gen !== genRef.current) clearInterval(retry);
      else evaluate();
    }, INVITE_TIMEOUT_MS);

    lobby.subscribe((state) => {
      if (gen !== genRef.current) return;
      if (state === "SUBSCRIBED") {
        void lobby.track({
          id: me,
          joinedAt: joinedAtRef.current,
          blocks: blocksRef.current,
        });
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
        leaveLobby();
        setError("Couldn't reach the chat server. Check your connection and try again.");
        setStatus("error");
      }
    });
  }, [joinRoom, leaveLobby, setStatus]);

  useEffect(() => {
    joinLobbyRef.current = joinLobby;
  }, [joinLobby]);

  /** Start looking for a new stranger (also used for "New chat"). */
  const findStranger = useCallback(() => {
    if (statusRef.current === "chatting" || statusRef.current === "connecting") {
      endChat("you-left");
    }
    if (!myIdRef.current) myIdRef.current = newId();
    clearTimers();
    leaveLobby();
    joinedAtRef.current = Date.now();
    setError(null);
    setEndReason(null);
    setMessages([]);
    setPartnerMask(null);
    setPartnerCountry(null);
    setStrangerTyping(false);
    joinLobby();
    trackEvent("chat_search");
  }, [clearTimers, endChat, joinLobby, leaveLobby]);

  const cancelSearch = useCallback(() => {
    genRef.current += 1;
    clearTimers();
    leaveLobby();
    leaveRoom(false);
    partnerRef.current = null;
    setStatus("idle");
  }, [clearTimers, leaveLobby, leaveRoom, setStatus]);

  const leaveChat = useCallback(() => endChat("you-left"), [endChat]);

  const reportStranger = useCallback(() => {
    const partner = partnerRef.current;
    if (partner && !blocksRef.current.includes(partner)) {
      blocksRef.current = [...blocksRef.current, partner];
    }
    endChat("reported");
  }, [endChat]);

  const sendMessage = useCallback((raw: string): SendResult => {
    const room = roomRef.current;
    if (!room || statusRef.current !== "chatting") {
      return { ok: false, reason: "offline" };
    }
    const text = raw.trim();
    if (!text) return { ok: false, reason: "empty" };
    if (text.length > MAX_MESSAGE_LENGTH) return { ok: false, reason: "too-long" };
    if (containsLink(text)) return { ok: false, reason: "link" };
    const now = Date.now();
    if (now - lastSentAtRef.current < MIN_SEND_INTERVAL_MS) {
      return { ok: false, reason: "too-fast" };
    }
    lastSentAtRef.current = now;
    lastTypingSentAtRef.current = 0;

    void room
      .send({ type: "broadcast", event: "msg", payload: { text } })
      .catch(() => {});
    setMessages((prev) => [...prev, { id: newId(), from: "me", text, ts: now }]);
    return { ok: true };
  }, []);

  /** Send a photo that was already masked by renderChatImage. */
  const sendImage = useCallback(
    async (dataUrl: string): Promise<SendResult> => {
      const room = roomRef.current;
      if (!room || statusRef.current !== "chatting") {
        return { ok: false, reason: "offline" };
      }
      const now = Date.now();
      if (now - lastImageSentAtRef.current < MIN_IMAGE_INTERVAL_MS) {
        return { ok: false, reason: "too-fast" };
      }
      if (!isValidIncomingImage(dataUrl)) return { ok: false, reason: "too-long" };
      lastImageSentAtRef.current = now;

      const id = newId();
      const chunks = splitIntoChunks(dataUrl);
      for (let i = 0; i < chunks.length; i++) {
        const res = await room
          .send({
            type: "broadcast",
            event: "img",
            payload: { id, i, n: chunks.length, d: chunks[i] },
          })
          .catch(() => "error");
        if (res !== "ok") return { ok: false, reason: "offline" };
      }
      setMessages((prev) => [
        ...prev,
        { id, from: "me", text: "", image: dataUrl, ts: now },
      ]);
      return { ok: true };
    },
    []
  );

  const notifyTyping = useCallback(() => {
    const room = roomRef.current;
    if (!room || statusRef.current !== "chatting") return;
    const now = Date.now();
    if (now - lastTypingSentAtRef.current < TYPING_SEND_INTERVAL_MS) return;
    lastTypingSentAtRef.current = now;
    void room
      .send({ type: "broadcast", event: "typing", payload: {} })
      .catch(() => {});
  }, []);

  // Tell the stranger right away when this tab closes, instead of waiting
  // for presence to time out.
  useEffect(() => {
    const onPageHide = () => {
      leaveRoom(true);
      leaveLobby();
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      genRef.current += 1;
      clearTimers();
      onPageHide();
      // Next keeps this page alive (hidden) after Back and restores its
      // state on Forward. The connection is gone now, so start fresh
      // instead of showing a dead conversation.
      partnerRef.current = null;
      statusRef.current = "idle";
      setStatusState("idle");
      setMessages([]);
      setStrangerTyping(false);
      setPartnerMask(null);
      setPartnerCountry(null);
      setEndReason(null);
    };
  }, [clearTimers, leaveLobby, leaveRoom]);

  const rerollMask = useCallback(() => {
    if (statusRef.current !== "idle" && statusRef.current !== "error") return;
    setRolledMask(randomMask(myMaskRef.current ?? undefined));
  }, []);

  return {
    myMask,
    myCountry,
    showCountry,
    setShowCountry,
    partnerCountry,
    partnerMask,
    rerollMask,
    status,
    messages,
    waitingCount,
    strangerTyping,
    endReason,
    error,
    findStranger,
    cancelSearch,
    leaveChat,
    reportStranger,
    sendMessage,
    sendImage,
    notifyTyping,
  };
}
