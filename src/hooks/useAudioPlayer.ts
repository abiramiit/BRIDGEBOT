import { useCallback, useRef, useState } from "react";

export function useAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const queueRef = useRef<string[]>([]);
  const playingRef = useRef(false);

  const playNext = useCallback(async () => {
    if (playingRef.current) return;
    const next = queueRef.current.shift();
    if (!next) {
      setIsPlaying(false);
      return;
    }
    playingRef.current = true;
    setIsPlaying(true);
    try {
      const audio = new Audio(`data:audio/mpeg;base64,${next}`);
      await new Promise<void>((resolve) => {
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
        audio.play().catch(() => resolve());
      });
    } finally {
      playingRef.current = false;
      void playNext();
    }
  }, []);

  const enqueue = useCallback(
    (audioBase64: string) => {
      queueRef.current.push(audioBase64);
      if (!playingRef.current) void playNext();
    },
    [playNext],
  );

  return { isPlaying, enqueue };
}
