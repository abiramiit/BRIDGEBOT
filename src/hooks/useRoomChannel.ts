import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface TranslationBroadcast {
  targetLang: string;
  text: string;
}

export interface RoomMember {
  id: string;
  role: "admin" | "worker";
  language: string;
}

export type AdminStatus = "idle" | "speaking" | "translating" | "broadcasting";

// Stable tab ID so every log line is traceable to a specific browser tab
const TAB_ID = Math.random().toString(36).slice(2, 6).toUpperCase();

export function useRoomChannel(
  roomId: string | undefined,
  myRole: "admin" | "worker",
  myLanguage: string,
  onTranslation: (b: TranslationBroadcast) => void,
  onAnyTranslation?: (b: TranslationBroadcast) => void,
) {
  const [connected, setConnected] = useState(false);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>("idle");

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const subscribedRef = useRef(false);
  const onTranslationRef = useRef(onTranslation);
  onTranslationRef.current = onTranslation;
  const myLanguageRef = useRef(myLanguage);
  myLanguageRef.current = myLanguage;
  const myRoleRef = useRef(myRole);
  myRoleRef.current = myRole;
  const onAnyTranslationRef = useRef(onAnyTranslation);
  onAnyTranslationRef.current = onAnyTranslation;

  // Re-track presence when language changes — no channel recreation needed
  useEffect(() => {
    if (!subscribedRef.current || !channelRef.current) return;
    channelRef.current.track({ role: myRole, language: myLanguage });
  }, [myLanguage, myRole]);

  // Channel lifecycle — stable on roomId + myRole only
  useEffect(() => {
    if (!roomId) return;

    const presenceKey = `${myRole}-${Math.random().toString(36).slice(2)}`;
    const channelName = `room:${roomId}`;

    console.log(`[channel:${TAB_ID}] creating ${channelName} as ${myRole}`);

    const channel = supabase.channel(channelName, {
      config: {
        broadcast: { self: false }, // don't echo back to sender
        presence: { key: presenceKey },
      },
    });

    channelRef.current = channel;
    subscribedRef.current = false;

    const syncMembers = () => {
      const state = channel.presenceState<{ role: "admin" | "worker"; language: string }>();
      const list: RoomMember[] = [];
      for (const [key, presences] of Object.entries(state)) {
        const p = (presences as Array<{ role: "admin" | "worker"; language: string }>)[0];
        if (p) list.push({ id: key, role: p.role, language: p.language });
      }
      setMembers(list);
    };

    channel.on("presence", { event: "sync" }, syncMembers);
    channel.on("presence", { event: "join" }, syncMembers);
    channel.on("presence", { event: "leave" }, syncMembers);

    channel.on("broadcast", { event: "translation" }, (msg) => {
      const payload = msg.payload as TranslationBroadcast;
      console.log(
        `%c[channel:${TAB_ID}] BROADCAST RECEIVED targetLang=${payload.targetLang} myLang=${myLanguageRef.current} match=${payload.targetLang === myLanguageRef.current}`,
        "background:#1a3a1a;color:#4ade80;font-weight:bold",
      );
      if (payload.targetLang === myLanguageRef.current) {
        onTranslationRef.current(payload);
      }
      onAnyTranslationRef.current?.(payload);
    });

    channel.on("broadcast", { event: "admin_status" }, (msg) => {
      setAdminStatus((msg.payload as { status: AdminStatus }).status);
    });

    channel.subscribe(async (status) => {
      console.log(`[channel:${TAB_ID}] ${channelName} → ${status}`);
      if (status === "SUBSCRIBED") {
        subscribedRef.current = true;
        setConnected(true);
        await channel.track({ role: myRoleRef.current, language: myLanguageRef.current });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        subscribedRef.current = false;
        setConnected(false);
      }
    });

    return () => {
      console.log(`[channel:${TAB_ID}] removing ${channelName}`);
      subscribedRef.current = false;
      channelRef.current = null;
      setConnected(false);
      setMembers([]);
      setAdminStatus("idle");
      supabase.removeChannel(channel);
    };
  }, [roomId, myRole]); // myLanguage excluded — handled by re-track effect above

  const broadcastTranslation = useCallback(async (targetLang: string, text: string) => {
    if (!subscribedRef.current || !channelRef.current) {
      console.warn("[channel] broadcastTranslation skipped — not subscribed");
      return;
    }
    console.log(`[channel:${TAB_ID}] sending targetLang=${targetLang}`);
    const result = await channelRef.current.send({
      type: "broadcast",
      event: "translation",
      payload: { targetLang, text } as TranslationBroadcast,
    });
    console.log(`[channel:${TAB_ID}] send result:`, result);
  }, []);

  const broadcastAdminStatus = useCallback((status: AdminStatus) => {
    if (!subscribedRef.current || !channelRef.current) return;
    channelRef.current.send({
      type: "broadcast",
      event: "admin_status",
      payload: { status },
    });
    setAdminStatus(status);
  }, []);

  return { connected, members, adminStatus, broadcastAdminStatus, broadcastTranslation };
}
