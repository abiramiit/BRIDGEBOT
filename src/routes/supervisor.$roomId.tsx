import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { QrCode, X, Volume2, Users, Mic } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSelector } from "@/components/LanguageSelector";
import { MultiLanguageSelector } from "@/components/MultiLanguageSelector";
import { PushToTalkButton } from "@/components/PushToTalkButton";
import { QRCodeDisplay } from "@/components/QRCodeDisplay";
import { StatusIndicator } from "@/components/StatusIndicator";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { useRoomChannel, type TranslationBroadcast } from "@/hooks/useRoomChannel";
import { translateAndBroadcast } from "@/lib/translation.functions";
import { LANGUAGES, getLanguageName } from "@/lib/languages";

export const Route = createFileRoute("/supervisor/$roomId")({
  component: SupervisorView,
});

function SupervisorView() {
  const { roomId } = Route.useParams();
  const navigate = useNavigate();
  const translate = useServerFn(translateAndBroadcast);

  const [sourceLang, setSourceLang] = useState<string>("en");
  const [targetLangs, setTargetLangs] = useState<string[]>(["es", "hi", "ta"]);
  const [busy, setBusy] = useState(false);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [lastLatency, setLastLatency] = useState<number | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isRecording, error: recError, start, stop, supported } = useSpeechRecognition(sourceLang);
  const { isPlaying, speak } = useSpeechSynthesis();

  const onTranslation = useCallback(
    (b: TranslationBroadcast) => speak(b.text, b.targetLang),
    [speak],
  );

  const { connected, members, broadcastAdminStatus } = useRoomChannel(
    roomId,
    "admin",
    sourceLang,
    onTranslation,
  );

  const workerCount = members.filter((m) => m.role === "worker").length;

  const { data: room } = useQuery({
    queryKey: ["room", roomId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rooms")
        .select("id, code, name")
        .eq("id", roomId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: logs } = useQuery({
    queryKey: ["logs", roomId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("translation_logs")
        .select("source_lang, target_lang, transcript_snippet, latency_ms, created_at")
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (recError) setError(recError);
  }, [recError]);

  const handleStart = () => {
    broadcastAdminStatus("speaking");
    start();
  };

  const handleStop = async () => {
    // Keep "speaking" status while we wait for the recognition engine to flush
    const transcript = await stop();

    if (!transcript) {
      broadcastAdminStatus("idle");
      setError("No speech detected — please try again.");
      return;
    }
    if (targetLangs.length === 0) {
      broadcastAdminStatus("idle");
      return;
    }

    // Now we have a transcript — move through the states
    broadcastAdminStatus("translating");
    setBusy(true);
    setError(null);
    setLastTranscript(transcript);
    const t0 = Date.now();
    try {
      broadcastAdminStatus("broadcasting");
      const result = await translate({
        data: { roomId, transcript, sourceLang, targetLangs },
      });
      setLastLatency(Date.now() - t0);
      if (result.failed.length > 0) {
        setError(`Partial failure: ${result.failed.join("; ")}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Translation failed");
    } finally {
      setBusy(false);
      broadcastAdminStatus("idle");
    }
  };

  const [joinUrl, setJoinUrl] = useState("");
  useEffect(() => {
    if (room) setJoinUrl(`${window.location.origin}/room/${roomId}`);
  }, [room, roomId]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-5 py-6">

        {/* Header */}
        <header className="mb-6 flex items-center justify-between gap-3">
          <button
            onClick={() => navigate({ to: "/" })}
            className="text-xs uppercase tracking-widest text-foreground/50 hover:text-foreground"
          >
            ← Home
          </button>
          <div className="flex-1 text-center">
            <p className="text-xs uppercase tracking-widest text-foreground/50">
              {room?.name ?? "Worksite"}
            </p>
            <p className="font-mono text-base font-bold tracking-widest">{room?.code ?? "…"}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              aria-label="Speaker status"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                isPlaying ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground/50"
              }`}
            >
              <Volume2 className="h-4 w-4" />
            </button>
            <button
              onClick={() => setShowQR(true)}
              className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-primary"
            >
              <QrCode className="h-5 w-5" /> QR
            </button>
          </div>
        </header>

        {/* Status bar */}
        <div className="mb-4 flex items-center justify-between">
          <StatusIndicator connected={connected} latencyMs={lastLatency} />
          <button
            onClick={() => setShowMembers((v) => !v)}
            className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary"
          >
            <Users className="h-3.5 w-3.5" />
            {workerCount} worker{workerCount !== 1 ? "s" : ""} in room
          </button>
        </div>

        {/* Member list (collapsible) */}
        {showMembers && (
          <div className="mb-4 rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-[10px] uppercase tracking-widest text-foreground/40">
              People in room ({members.length})
            </p>
            {members.length === 0 ? (
              <p className="text-xs text-foreground/40">No one yet.</p>
            ) : (
              <ul className="space-y-1">
                {members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2">
                      {m.role === "admin" ? (
                        <Mic className="h-3 w-3 text-primary" />
                      ) : (
                        <Volume2 className="h-3 w-3 text-foreground/50" />
                      )}
                      <span className={m.role === "admin" ? "font-semibold text-primary" : "text-foreground/80"}>
                        {m.role === "admin" ? "You (Admin)" : "Worker"}
                      </span>
                    </span>
                    <span className="text-foreground/40">{getLanguageName(m.language)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <p className="mb-4 text-center text-xs text-foreground/40">
          Broadcasting to {targetLangs.length} language{targetLangs.length === 1 ? "" : "s"}
        </p>

        {!supported && (
          <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            Speech recognition is not supported in this browser. Use Chrome or Edge.
          </p>
        )}

        {/* PTT */}
        <section className="flex flex-col items-center gap-6 py-8">
          <PushToTalkButton
            isRecording={isRecording}
            isBusy={busy}
            disabled={targetLangs.length === 0 || !supported}
            onStart={handleStart}
            onStop={handleStop}
          />
          {lastTranscript && (
            <div className="w-full rounded-lg border border-border bg-card/60 p-3">
              <p className="text-[10px] uppercase tracking-widest text-foreground/40">
                Heard ({getLanguageName(sourceLang)})
              </p>
              <p className="mt-1 text-sm text-foreground/90">{lastTranscript}</p>
            </div>
          )}
          {error && (
            <p className="w-full rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </section>

        {/* Language config */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4">
          <LanguageSelector value={sourceLang} onChange={setSourceLang} label="I speak" />
          <div>
            <p className="mb-2 text-sm font-medium text-foreground/80">Translate to</p>
            <MultiLanguageSelector
              value={targetLangs}
              onChange={setTargetLangs}
              exclude={sourceLang}
            />
          </div>
        </section>

        {/* Recent logs */}
        <section className="mt-6 rounded-2xl border border-border bg-card p-4">
          <h3 className="mb-3 text-sm font-semibold">Recent translations</h3>
          {logs && logs.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {logs.map((l, i) => (
                <li
                  key={i}
                  className="flex items-start justify-between gap-2 border-b border-border/50 pb-2 last:border-0"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-foreground/50">
                      {getLanguageName(l.source_lang)} → {getLanguageName(l.target_lang)}
                    </span>
                    <p className="truncate text-foreground/80">{l.transcript_snippet}</p>
                  </div>
                  <span className="shrink-0 text-foreground/40">
                    {l.latency_ms ? `${(l.latency_ms / 1000).toFixed(1)}s` : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-foreground/40">No translations yet.</p>
          )}
        </section>
      </div>

      {/* QR modal */}
      {showQR && joinUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 px-6 backdrop-blur"
          onClick={() => setShowQR(false)}
        >
          <div
            className="relative flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowQR(false)}
              className="absolute right-3 top-3 text-foreground/50 hover:text-foreground"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-semibold">Workers scan to join</h3>
            <QRCodeDisplay value={joinUrl} size={240} />
            <p className="font-mono text-2xl font-bold tracking-widest">{room?.code}</p>
            <p className="text-xs text-foreground/50">{LANGUAGES.length} languages supported</p>
          </div>
        </div>
      )}
    </main>
  );
}
