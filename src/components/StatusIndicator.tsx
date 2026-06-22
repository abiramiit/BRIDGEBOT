interface Props {
  connected: boolean;
  latencyMs?: number | null;
}

export function StatusIndicator({ connected, latencyMs }: Props) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs backdrop-blur">
      <span
        className={`h-2 w-2 rounded-full ${connected ? "bg-primary animate-pulse" : "bg-destructive"}`}
        aria-hidden
      />
      <span className="text-foreground/80">
        {connected ? "Connected" : "Reconnecting…"}
      </span>
      {latencyMs != null && (
        <span className="text-foreground/50">· {(latencyMs / 1000).toFixed(1)}s</span>
      )}
    </div>
  );
}
