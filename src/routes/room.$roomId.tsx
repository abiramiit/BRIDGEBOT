import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Volume2, Headphones, Users, Mic, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LanguageSelector } from "@/components/LanguageSelector";
import { StatusIndicator } from "@/components/StatusIndicator";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { useRoomChannel, type TranslationBroadcast, type AdminStatus } from "@/hooks/useRoomChannel";
import { getLanguageName } from "@/lib/languages";

export const Route = createFileRoute("/room/$roomId")({
  component: WorkerView,
});

type Step = "pick-language" | "listening";

function AdminStatusBanner({ status }: { status: AdminStatus }) {
  if (status === "idle") return null;

  const config: Record<Exclude<AdminStatus, "idle">, { label: string; color: string }> = {
    speaking:      { label: "Admin is speaking…",         color: "bg-blue-500/10 text-blue-400 border-blue-500/30" },
    translating:   { label: "Translating…",               color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30" },
    broadcasting:  { label: "Broadcasting to your device", color: "bg-primary/10 text-primary border-primary/30" },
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

  const [step, setStep] = useState<Step>("pick-language");
  const [language, setLanguage] = useState<string>("en");
  useEffect(() => {
    const saved = localStorage.getItem("bridgebot:language");
    if (saved) setLanguage(saved);
  }, []);

  const [lastText, setLastText] = useState<string | null>(null);

  const { isPlaying, speak } = useSpeechSynthesis();

  const onTranslation = useCallback(
    (b: TranslationBroadcast) => {
      speak(b.text, language);
      setLastText(b.text);
    },
    [speak, language],
  );

  const { connected, members, adminStatus } = useRoomChannel(
    step === "listening" ? roomId : undefined,
    "worker",
    language,
    onTranslation,
  );

  const workerCount = members.filter((m) => m.role === "worker").length;
  const adminOnline = members.some((m) => m.role === "admin");

  useEffect(() => {
    localStorage.setItem("bridgebot:language", language);
  }, [language]);

  const { data: room, isLoading } = useQuery({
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
            onClick={() => setStep("listening")}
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
      <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-8">

        {/* Header */}
        <header className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-foreground/50">{room.name}</p>
            <p className="font-mono text-lg font-bold tracking-widest">{room.code}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusIndicator connected={connected} />
            <button
              onClick={() => setStep("pick-language")}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-foreground/60 hover:border-primary hover:text-foreground"
            >
              {getLanguageName(language)}
            </button>
          </div>
        </header>

        {/* Room members strip */}
        <div className="mb-5 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-foreground/60">
            <Mic className={`h-3.5 w-3.5 ${adminOnline ? "text-primary" : "text-foreground/30"}`} />
            <span className={adminOnline ? "text-primary font-medium" : "text-foreground/40"}>
              Admin {adminOnline ? "online" : "offline"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-foreground/50">
            <Users className="h-3.5 w-3.5" />
            {workerCount} worker{workerCount !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Admin status banner */}
        <div className="mb-5">
          <AdminStatusBanner status={adminStatus} />
        </div>

        {/* Speaker */}
        <div className="flex flex-1 flex-col items-center justify-center gap-6">
          <div
            className={`relative flex h-44 w-44 items-center justify-center rounded-full transition-all duration-300 ${
              isPlaying
                ? "scale-110 bg-primary/25 ring-8 ring-primary/20"
                : adminStatus !== "idle"
                  ? "bg-yellow-500/10 ring-2 ring-yellow-500/20"
                  : "bg-card ring-1 ring-border"
            }`}
          >
            {isPlaying && (
              <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
            )}
            <Volume2
              className={`h-20 w-20 transition-colors duration-300 ${
                isPlaying ? "text-primary" : adminStatus !== "idle" ? "text-yellow-400/60" : "text-foreground/30"
              }`}
            />
          </div>

          <p className="text-sm font-medium uppercase tracking-widest text-foreground/60">
            {isPlaying
              ? "Speaking translation…"
              : adminStatus === "speaking"
                ? "Admin is speaking…"
                : adminStatus === "translating"
                  ? "Translating…"
                  : adminStatus === "broadcasting"
                    ? "Incoming…"
                    : "Waiting for broadcast…"}
          </p>

          {lastText && (
            <div className="w-full rounded-xl border border-border bg-card p-4 text-center">
              <p className="text-[10px] uppercase tracking-widest text-foreground/40">
                Last message · {getLanguageName(language)}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/90">"{lastText}"</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
