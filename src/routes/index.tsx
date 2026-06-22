import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Radio, Languages, ScanLine } from "lucide-react";
import { createRoom, getRoomByCode } from "@/lib/rooms.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BridgeBot — Real-time multilingual voice translator" },
      {
        name: "description",
        content:
          "Push-to-talk voice translation for multilingual worksites. Speak once, every worker hears it in their language.",
      },
      { property: "og:title", content: "BridgeBot — Real-time voice translator" },
      {
        property: "og:description",
        content: "Speak once, every worker hears it in their language. Built for industrial sites.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const navigate = useNavigate();
  const create = useServerFn(createRoom);
  const join = useServerFn(getRoomByCode);
  const [name, setName] = useState("Worksite");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"create" | "join" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleCreate = async () => {
    setBusy("create");
    setErr(null);
    try {
      const room = await create({ data: { name: name || "Worksite" } });
      navigate({ to: "/supervisor/$roomId", params: { roomId: room.id } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not create room");
    } finally {
      setBusy(null);
    }
  };

  const handleJoin = async () => {
    if (!code.trim()) return;
    setBusy("join");
    setErr(null);
    try {
      const room = await join({ data: { code: code.trim() } });
      navigate({ to: "/room/$roomId", params: { roomId: room.id } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Room not found");
    } finally {
      setBusy(null);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
        <header className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
            <Radio className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">BridgeBot</h1>
            <p className="text-xs text-foreground/60">Real-time site translator</p>
          </div>
        </header>

        <section className="mb-10">
          <h2 className="text-3xl font-bold leading-tight">
            Speak once. <span className="text-primary">Heard everywhere.</span>
          </h2>
          <p className="mt-3 text-sm text-foreground/70">
            Push to talk in your language — every worker's phone plays it back in theirs.
          </p>
        </section>

        <div className="space-y-6 rounded-2xl border border-border bg-card p-5 shadow-lg">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Radio className="h-4 w-4 text-primary" /> Start a session
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Worksite name"
              maxLength={80}
              className="w-full rounded-lg border border-border bg-background px-4 py-3 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button
              onClick={handleCreate}
              disabled={busy !== null}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              {busy === "create" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
              Create supervisor room
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-foreground/40">
            <span className="h-px flex-1 bg-border" />
            OR
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ScanLine className="h-4 w-4 text-primary" /> Join as worker
            </div>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Room code (e.g. AB23CD)"
              maxLength={8}
              className="w-full rounded-lg border border-border bg-background px-4 py-3 text-base uppercase tracking-widest focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button
              onClick={handleJoin}
              disabled={busy !== null || !code.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-primary bg-transparent px-4 py-3 font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-50"
            >
              {busy === "join" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Join room
            </button>
          </div>

          {err && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>
          )}
        </div>

        <footer className="mt-auto pt-10 text-center text-xs text-foreground/40">
          <Link to="/" className="hover:text-foreground/70">
            BridgeBot · built by Nivetha
          </Link>
        </footer>
      </div>
    </main>
  );
}
