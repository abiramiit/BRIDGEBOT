import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Volume2, Headphones, Users, Mic, Loader2, Clock, Play } from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { StatusIndicator } from "@/components/StatusIndicator";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { useRoomChannel, type TranslationBroadcast, type AdminStatus } from "@/hooks/useRoomChannel";
import { getLanguageName } from "@/lib/languages";
import { getRoomById } from "@/lib/rooms.functions";

export const Route = createFileRoute("/room/$roomId")({
  component: WorkerView,
});

type Step = "pick-language" | "listening";

interface HistoryEntry {
  id: number;
  time: string;
  langs: { lang: string; text: string }[]; // all languages received in this broadcast round
}

function AdminStatusBanner({ status }: { status: AdminStatus }) {
  if (status === "idle") return null;

  const config: Record<Exclude<AdminStatus, "idle">, { label: string; color: string }> = {
    speaking:     { label: "Admin is speaking…",          color: "bg-blue-500/10 text-blue-400 border-blue-500/30" },
    translating:  { label: "Translating…",                color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30" },
    broadcasting: { label: "Broadcasting to your device", color: "bg-primary/10 text-primary border-primary/30" },
  };

  const { label, color } = config[status];

  return (
    <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${color}`}>
      <Loader2 className="h-4 w-4 animate-spin" />
      {label}
    </div>
  );
}

function WorkerView() {
  const { roomId } = Route.useParams();
  const navigate = useNavigate();

  // ── All hooks unconditionally at the top ─────────────────────────────────

  const [step, setStep] = useState<Step>("pick-language");
  const [language, setLanguage] = useState<string>(
    () => (typeof localStorage !== "undefined" ? localStorage.getItem("bridgebot:language") ?? "en" : "en"),
  );
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  // Buffer incoming translations into rounds — broadcasts for the same round arrive within ~2s
  const pendingRoundRef = useRef<{ id: number; time: string; langs: { lang: string; text: string }[] } | null>(null);
  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("bridgebot:language", language);
    }
  }, [language]);

  const languageRef = useRef(language);
  languageRef.current = language;

  const { isPlaying, speak, replay } = useSpeechSynthesis();

  const flushRound = useCallback(() => {
    if (!pendingRoundRef.current) return;
    const round = pendingRoundRef.current;
    pendingRoundRef.current = null;
    setHistory((prev) => [round, ...prev]);
  }, []);

  // Unlock browser audio on the "Enter room" tap — required by mobile/Safari autoplay policy
  const handleEnterRoom = useCallback(() => {
    try {
      // Unlock autoplay for <audio> elements — required by mobile/Safari
      const audio = new Audio();
      audio.play().catch(() => {});
      const ctx = new AudioContext();
      ctx.resume().then(() => ctx.close()).catch(() => {});
    } catch { /* ignore */ }
    setStep("listening");
  }, []);

  const onTranslation = useCallback(
    (b: TranslationBroadcast) => {
      // b.targetLang === languageRef.current (guaranteed by useRoomChannel filter)
      // Pass languageRef.current so voice always matches the currently selected language
      speak(b.text, languageRef.current);
      setStep("listening");
    },
    [speak],
  );

  const onAnyTranslation = useCallback(
    (b: TranslationBroadcast) => {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      // Accumulate into the current pending round
      if (!pendingRoundRef.current) {
        pendingRoundRef.current = { id: Date.now(), time, langs: [] };
      }
      const existing = pendingRoundRef.current.langs.find((l) => l.lang === b.targetLang);
      if (!existing) {
        pendingRoundRef.current.langs.push({ lang: b.targetLang, text: b.text });
      }
      // Flush after 2s of no new arrivals
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      roundTimerRef.current = setTimeout(flushRound, 2000);
    },
    [flushRound],
  );

  const { connected, members, adminStatus } = useRoomChannel(
    roomId,
    "worker",
    language,
    onTranslation,
    onAnyTranslation,
  );

  const getRoom = useServerFn(getRoomById);
  const { data: room, isLoading } = useQuery({
    queryKey: ["room", roomId],
    queryFn: () => getRoom({ data: { id: roomId } }),
    retry: false,
  });

  const workerCount = members.filter((m) => m.role === "worker").length;
  const adminOnline = members.some((m) => m.role === "admin");
  const latestEntry = history[0] ?? null;
  const latestMyLang = latestEntry?.langs.find((l) => l.lang === language) ?? latestEntry?.langs[0] ?? null;

  // ── Early returns only after all hooks ───────────────────────────────────

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground/60">
        Loading room…
      </main>
    );
  }

  if (!room) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <p className="text-foreground/70">Room not found.</p>
        <button onClick={() => navigate({ to: "/" })} className="text-primary underline">
          Back home
        </button>
      </main>
    );
  }

  // ── Step 1: Language picker ──────────────────────────────────────────────
  if (step === "pick-language") {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-8 px-6 py-10">
          <div className="text-center">
            <p className="text-xs uppercase tracking-widest text-foreground/50">{room.name}</p>
            <p className="font-mono text-2xl font-bold tracking-widest">{room.code}</p>
          </div>

          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/20">
            <Headphones className="h-10 w-10 text-primary" />
          </div>

          <div className="w-full space-y-2 text-center">
            <p className="text-lg font-semibold">Choose your language</p>
            <p className="text-sm text-foreground/60">
              You will hear all announcements spoken in this language.
            </p>
          </div>

          <div className="w-full">
            <LanguageSelector value={language} onChange={setLanguage} label="I want to hear" />
          </div>

          <button
            onClick={handleEnterRoom}
            className="w-full rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground shadow-lg transition hover:opacity-90"
          >
            Enter room — {getLanguageName(language)}
          </button>
        </div>
      </main>
    );
  }

  // ── Step 2: Listening room ───────────────────────────────────────────────
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6">

        {/* Header */}
        <header className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-foreground/40">{room.name}</p>
            <p className="font-mono text-base font-bold tracking-widest">{room.code}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusIndicator connected={connected} />
            <button
              onClick={() => setStep("pick-language")}
              className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground/60 transition hover:border-primary hover:text-primary"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {getLanguageName(language)}
            </button>
          </div>
        </header>

        {/* Status row */}
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-border bg-card/60 px-4 py-2.5 backdrop-blur">
          <div className="flex items-center gap-2 text-xs">
            <span className={`flex h-2 w-2 rounded-full ${
              adminOnline ? "bg-emerald-400 shadow-[0_0_6px_2px_rgba(52,211,153,0.4)]" : "bg-foreground/20"
            }`} />
            <span className={adminOnline ? "font-medium text-foreground/80" : "text-foreground/40"}>
              {adminOnline ? "Admin live" : "Admin offline"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-foreground/40">
            <Users className="h-3 w-3" />
            {workerCount}
          </div>
        </div>

        {/* Admin status banner */}
        {adminStatus !== "idle" && (
          <div className="mb-4">
            <AdminStatusBanner status={adminStatus} />
          </div>
        )}

        {/* Audio orb */}
        <div className="mb-6 flex justify-center">
          <div className="relative flex items-center justify-center">
            {/* Outer glow rings */}
            {isPlaying && (
              <>
                <span className="absolute h-40 w-40 animate-ping rounded-full bg-primary/10" />
                <span className="absolute h-32 w-32 animate-pulse rounded-full bg-primary/15" />
              </>
            )}
            <div
              className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 transition-all duration-500 ${
                isPlaying
                  ? "border-primary/60 bg-primary/20 shadow-[0_0_32px_8px_rgba(var(--primary)/0.25)]"
                  : adminStatus !== "idle"
                    ? "border-yellow-500/40 bg-yellow-500/10"
                    : "border-border bg-card"
              }`}
            >
              <Volume2
                className={`h-10 w-10 transition-all duration-300 ${
                  isPlaying ? "scale-110 text-primary" : adminStatus !== "idle" ? "text-yellow-400/70" : "text-foreground/25"
                }`}
              />
            </div>
          </div>
        </div>

        {/* Latest translation card */}
        {latestEntry && latestMyLang ? (
          <div className="mb-5 overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent shadow-sm">
            {/* Card header */}
            <div className="flex items-center justify-between border-b border-primary/15 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-1.5 w-1.5 rounded-full bg-primary" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-primary/80">Latest</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-foreground/40">
                <Clock className="h-3 w-3" />
                {latestEntry.time}
              </div>
            </div>
            {/* Main text */}
            <div className="px-4 py-3">
              <p className="text-base font-semibold leading-relaxed text-foreground">
                {latestMyLang.text}
              </p>
              {isPlaying && (
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="h-1 w-1 animate-bounce rounded-full bg-primary [animation-delay:0ms]" />
                  <span className="h-1 w-1 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
                  <span className="h-1 w-1 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
                  <span className="ml-1 text-[10px] text-primary">Speaking</span>
                </div>
              )}
            </div>
            {/* Language replay pills */}
            <div className="flex flex-wrap gap-1.5 border-t border-primary/15 px-4 py-2.5">
              {latestEntry.langs.map(({ lang, text }) => (
                <button
                  key={lang}
                  onClick={() => replay(text, lang)}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium transition-all ${
                    lang === language
                      ? "bg-primary text-primary-foreground shadow-sm hover:opacity-90"
                      : "border border-border/60 bg-card/80 text-foreground/50 hover:border-primary/50 hover:text-primary"
                  }`}
                >
                  <Play className="h-2.5 w-2.5" />
                  {getLanguageName(lang)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-5 flex flex-col items-center gap-3 rounded-2xl border border-border bg-card/40 px-4 py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground/5">
              <Mic className="h-5 w-5 text-foreground/20" />
            </div>
            <p className="text-sm text-foreground/40">
              {adminStatus === "speaking"
                ? "Admin is speaking…"
                : adminStatus === "translating"
                  ? "Translating…"
                  : adminStatus === "broadcasting"
                    ? "Incoming broadcast…"
                    : "Waiting for broadcast"}
            </p>
          </div>
        )}

        {/* Translation history — timeline */}
        {history.length > 1 && (
          <div className="rounded-2xl border border-border bg-card/40 px-4 py-4">
            <div className="mb-3 flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-foreground/30" />
              <span className="text-[10px] font-semibold uppercase tracking-widest text-foreground/30">History</span>
            </div>
            <ul className="relative space-y-0">
              {/* Vertical timeline line */}
              <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border/60" />
              {history.slice(1).map((entry) => {
                const myEntry = entry.langs.find((l) => l.lang === language) ?? entry.langs[0];
                return (
                  <li key={entry.id} className="group relative flex gap-4 pb-4 last:pb-0">
                    {/* Timeline dot */}
                    <div className="relative z-10 mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-border bg-card">
                      <span className="h-1.5 w-1.5 rounded-full bg-foreground/20" />
                    </div>
                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span className="text-[10px] text-foreground/35">{entry.time}</span>
                        <span className="text-[10px] text-foreground/25">·</span>
                        <span className="text-[10px] text-foreground/35">{entry.langs.length} lang{entry.langs.length !== 1 ? "s" : ""}</span>
                      </div>
                      <p className="mb-2 text-sm leading-snug text-foreground/70">{myEntry?.text}</p>
                      <div className="flex flex-wrap gap-1">
                        {entry.langs.map(({ lang, text }) => (
                          <button
                            key={lang}
                            onClick={() => replay(text, lang)}
                            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition-all ${
                              lang === language
                                ? "bg-primary/15 text-primary hover:bg-primary/25"
                                : "border border-border/50 text-foreground/40 hover:border-primary/40 hover:text-primary/70"
                            }`}
                          >
                            <Play className="h-2 w-2" />
                            {getLanguageName(lang)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
