import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { QrCode, X, Volume2, Users, Mic } from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { MultiLanguageSelector } from "@/components/MultiLanguageSelector";
import { PushToTalkButton } from "@/components/PushToTalkButton";
import { QRCodeDisplay } from "@/components/QRCodeDisplay";
import { StatusIndicator } from "@/components/StatusIndicator";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { useRoomChannel, type TranslationBroadcast } from "@/hooks/useRoomChannel";
import { translateAndBroadcast, translateSingle } from "@/lib/translation.functions";
import { getRoomById } from "@/lib/rooms.functions";
import { LANGUAGES, getLanguageName } from "@/lib/languages";

export const Route = createFileRoute("/supervisor/$roomId")({
  component: SupervisorView,
});

type LogEntry = {
  source_lang: string;
  target_lang: string;
  transcript_snippet: string;
  latency_ms: number;
};

function SupervisorView() {
  const { roomId } = Route.useParams();
  const navigate = useNavigate();
  const translate = useServerFn(translateAndBroadcast);
  const translateOne = useServerFn(translateSingle);
  const getRoom = useServerFn(getRoomById);

  const [sourceLang, setSourceLang] = useState<string>("en");
  // Default to ALL languages so every worker hears the broadcast regardless of their language
  const [targetLangs, setTargetLangs] = useState<string[]>(
    LANGUAGES.filter((l) => l.code !== "en").map((l) => l.code),
  );
  const [busy, setBusy] = useState(false);
  const [speakingLang, setSpeakingLang] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [lastTranslations, setLastTranslations] = useState<{ text: string; lang: string }[]>([]);
  const [lastLatency, setLastLatency] = useState<number | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [joinUrl, setJoinUrl] = useState("");
  const [textInput, setTextInput] = useState("");

  const sourceLangRef = useRef(sourceLang);
  sourceLangRef.current = sourceLang;
  const lastTranscriptRef = useRef(lastTranscript);
  lastTranscriptRef.current = lastTranscript;

  const { isRecording, error: recError, start, stop, supported } = useSpeechRecognition(sourceLang);
  const { isPlaying, speakQueued, replay } = useSpeechSynthesis();

  // Click a language pill → translate the last transcript into that language on demand, then speak it
  const handleSpeakLang = useCallback(
    async (lang: string) => {
      const transcript = lastTranscriptRef.current;
      if (!transcript || speakingLang) return;
      // Use cached translation if available
      const cached = lastTranslations.find((t) => t.lang === lang);
      if (cached) {
        replay(cached.text, lang);
        return;
      }
      // Translate on demand
      setSpeakingLang(lang);
      try {
        const result = await translateOne({
          data: { transcript, sourceLang: sourceLangRef.current, targetLang: lang },
        });
        setLastTranslations((prev) => [
          ...prev.filter((t) => t.lang !== lang),
          { lang, text: result.text },
        ]);
        replay(result.text, lang);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Translation failed");
      } finally {
        setSpeakingLang(null);
      }
    },
    [speakingLang, lastTranslations, replay, translateOne],
  );

  const onTranslation = useCallback((_b: TranslationBroadcast) => {}, []);

  const { connected, members, broadcastAdminStatus, broadcastTranslation } = useRoomChannel(
    roomId,
    "admin",
    sourceLang,
    onTranslation,
  );

  const workerCount = members.filter((m) => m.role === "worker").length;

  const { data: room } = useQuery({
    queryKey: ["room", roomId],
    queryFn: () => getRoom({ data: { id: roomId } }),
    retry: false,
  });

  useEffect(() => {
    setJoinUrl(`${window.location.origin}/room/${roomId}`);
  }, [roomId]);

  useEffect(() => {
    if (recError) setError(recError);
  }, [recError]);

  // Request mic permission early so the browser prompt appears on page load
  useEffect(() => {
    navigator.mediaDevices?.getUserMedia({ audio: true })
      .then((stream) => stream.getTracks().forEach((t) => t.stop()))
      .catch(() => setError("Microphone access denied. Please allow mic access and reload."));
  }, []);

  // When sourceLang changes, update targetLangs to exclude the new source
  useEffect(() => {
    setTargetLangs((prev) => prev.filter((l) => l !== sourceLang));
  }, [sourceLang]);

  const broadcastAll = async (transcript: string, translations: { targetLang: string; text: string }[]) => {
    await broadcastTranslation(sourceLangRef.current, transcript);
    for (const t of translations) {
      await broadcastTranslation(t.targetLang, t.text);
    }
    // Build ordered list: source lang first, then all target translations
    const allItems = [
      { text: transcript, lang: sourceLangRef.current },
      ...translations.map((t) => ({ text: t.text, lang: t.targetLang })),
    ];
    setLastTranslations(allItems);
    // Speak every translation (source + all targets) sequentially on the supervisor's device
    speakQueued(allItems);
  };

  const handleStart = () => {
    broadcastAdminStatus("speaking");
    start();
  };

  const handleTextTranslate = async () => {
    const transcript = textInput.trim();
    if (!transcript || targetLangs.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    setLastTranscript(transcript);
    setTextInput("");
    const t0 = Date.now();
    try {
      broadcastAdminStatus("translating");
      const result = await translate({
        data: { roomId, transcript, sourceLang, targetLangs },
      });
      const latency = Date.now() - t0;
      setLastLatency(latency);
      broadcastAdminStatus("broadcasting");
      await broadcastAll(result.transcript, result.translations);
      setLogs((prev) => [
        { source_lang: sourceLang, target_lang: targetLangs.join(", "), transcript_snippet: transcript, latency_ms: latency },
        ...prev.slice(0, 7),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Translation failed");
    } finally {
      setBusy(false);
      broadcastAdminStatus("idle");
    }
  };

  const handleStop = async () => {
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
      const latency = Date.now() - t0;
      setLastLatency(latency);
      await broadcastAll(result.transcript, result.translations);
      setLogs((prev) => [
        { source_lang: sourceLang, target_lang: targetLangs.join(", "), transcript_snippet: transcript, latency_ms: latency },
        ...prev.slice(0, 7),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Translation failed");
    } finally {
      setBusy(false);
      broadcastAdminStatus("idle");
    }
  };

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

        {/* Member list */}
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
              {lastTranslations.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {lastTranslations.map(({ lang }) => (
                    <button
                      key={lang}
                      onClick={() => handleSpeakLang(lang)}
                      disabled={speakingLang === lang}
                      className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground/70 transition hover:border-primary hover:text-primary disabled:opacity-50"
                    >
                      <Volume2 className="h-3 w-3" />
                      {getLanguageName(lang)}
                      {speakingLang === lang && <span className="ml-1 animate-pulse">…</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {error && (
            <p className="w-full rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </section>

        {/* Text input fallback */}
        <section className="flex gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleTextTranslate()}
            placeholder={`Type in ${getLanguageName(sourceLang)} and translate…`}
            disabled={busy}
            className="flex-1 rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
          />
          <button
            onClick={handleTextTranslate}
            disabled={busy || !textInput.trim() || targetLangs.length === 0}
            className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            Send
          </button>
        </section>

        {/* Language config */}
        <section className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-4">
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
          {logs.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {logs.map((l, i) => (
                <li
                  key={i}
                  className="flex items-start justify-between gap-2 border-b border-border/50 pb-2 last:border-0"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-foreground/50">
                      {getLanguageName(l.source_lang)} → {l.target_lang}
                    </span>
                    <p className="truncate text-foreground/80">{l.transcript_snippet}</p>
                  </div>
                  <span className="shrink-0 text-foreground/40">
                    {`${(l.latency_ms / 1000).toFixed(1)}s`}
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
