import { Mic, Loader2, MicOff } from "lucide-react";

interface Props {
  isRecording: boolean;
  isBusy: boolean;
  disabled?: boolean;
  onStart: () => void;
  onStop: () => void;
}

export function PushToTalkButton({ isRecording, isBusy, disabled, onStart, onStop }: Props) {
  const handleTap = () => {
    if (disabled || isBusy) return;
    if (isRecording) {
      onStop();
    } else {
      onStart();
    }
  };

  const label = isBusy ? "Translating…" : isRecording ? "Tap to stop" : "Tap to speak";

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={handleTap}
        disabled={disabled || isBusy}
        aria-label={label}
        className={`relative flex h-40 w-40 select-none items-center justify-center rounded-full shadow-xl transition-all ${
          isRecording
            ? "scale-110 bg-destructive ring-8 ring-destructive/30"
            : isBusy
              ? "bg-muted"
              : "bg-primary hover:scale-105 active:scale-95"
        } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
      >
        {isRecording && (
          <span className="absolute inset-0 animate-ping rounded-full bg-destructive/40" />
        )}
        {isBusy ? (
          <Loader2 className="h-16 w-16 animate-spin text-foreground" />
        ) : isRecording ? (
          <MicOff className="h-16 w-16 text-primary-foreground" />
        ) : (
          <Mic className="h-16 w-16 text-primary-foreground" />
        )}
      </button>
      <p className="text-sm font-medium uppercase tracking-wider text-foreground/70">{label}</p>
    </div>
  );
}
