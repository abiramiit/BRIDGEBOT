import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface TranslationBroadcast {
  targetLang: string;
  text: string;
}

export interface RoomMember {
  id: string;       // presence key (random per session)
  role: "admin" | "worker";
  language: string;
}

export type AdminStatus = "idle" | "speaking" | "translating" | "broadcasting";

export function useRoomChannel(
  roomId: string | undefined,
  myRole: "admin" | "worker",
  myLanguage: string,
  onTranslation: (b: TranslationBroadcast) => void,
) {
  const [connected, setConnected] = useState(false);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>("idle");
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!roomId) return;

    const presenceKey = Math.random().toString(36).slice(2);

    const channel = supabase.channel(`room:${roomId}`, {
      config: {
        broadcast: { self: true },
        presence: { key: presenceKey },
      },
    });

    channelRef.current = channel;

    // ── Presence ──────────────────────────────────────────────────────────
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

    // ── Translation broadcast ─────────────────────────────────────────────
    channel.on("broadcast", { event: "translation" }, (msg) => {
      const payload = msg.payload as TranslationBroadcast;
      if (myRole === "worker" && payload.targetLang === myLanguage) {
        onTranslation(payload);
      } else if (myRole === "admin") {
        onTranslation(payload);
      }
    });

    // ── Admin status broadcast ────────────────────────────────────────────
    channel.on("broadcast", { event: "admin_status" }, (msg) => {
      setAdminStatus((msg.payload as { status: AdminStatus }).status);
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        setConnected(true);
        await channel.track({ role: myRole, language: myLanguage });
      }
    });

    return () => {
      supabase.removeChannel(channel);
      setConnected(false);
      setMembers([]);
      setAdminStatus("idle");
      channelRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, myRole, myLanguage]);

  const broadcastAdminStatus = (status: AdminStatus) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "admin_status",
      payload: { status },
    });
    setAdminStatus(status);
  };

  return { connected, members, adminStatus, broadcastAdminStatus };
}
