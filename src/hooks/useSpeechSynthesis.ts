import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getBcp47 } from "@/lib/languages";
import { fetchTts } from "@/lib/tts.functions";

// ---------------------------------------------------------------------------
// Queue item
// ---------------------------------------------------------------------------
interface QueueItem {
  text: string;
  bcp47: string;
  langCode: string;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export function useSpeechSynthesis() {
  const [isPlaying, setIsPlaying] = useState(false);
  const queue = useRef<QueueItem[]>([]);
  const playingRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const drainRef = useRef<() => void>(() => {});
  const tts = useServerFn(fetchTts);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      queue.current = [];
      playingRef.current = false;
    };
  }, []);

  const drainQueue = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (playingRef.current || queue.current.length === 0) return;

    const item = queue.current.shift()!;
    playingRef.current = true;
    setIsPlaying(true);

    console.log(`[speech] ▶ lang=${item.langCode} bcp47=${item.bcp47} text="${item.text.slice(0, 60)}"`);

    let blobUrl: string | null = null;
    try {
      // Fetch audio via server proxy (bypasses CORS)
      const result = await tts({ data: { text: item.text, bcp47: item.bcp47 } });
      const byteChars = atob(result.base64);
      const bytes = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
      const blob = new Blob([bytes], { type: result.mimeType });
      blobUrl = URL.createObjectURL(blob);

      if (!audioRef.current) audioRef.current = new Audio();
      const audio = audioRef.current;
      audio.src = blobUrl;
      audio.volume = 1;

      await new Promise<void>((resolve) => {
        audio.onended = () => {
          console.log(`[speech] ■ ended ${item.langCode}`);
          resolve();
        };
        audio.onerror = (e) => {
          console.warn(`[speech] ✕ audio error ${item.langCode}:`, e);
          resolve();
        };
        audio.play().catch((err) => {
          console.warn(`[speech] autoplay blocked ${item.langCode}:`, err);
          resolve();
        });
      });
    } catch (err) {
      console.warn(`[speech] TTS fetch error ${item.langCode}:`, err);
    } finally {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      playingRef.current = false;
      if (queue.current.length === 0) setIsPlaying(false);
      // Drain next item
      drainRef.current();
    }
  }, [tts]);

  drainRef.current = drainQueue;

  const speak = useCallback(
    (text: string, langCode: string) => {
      const bcp47 = getBcp47(langCode);
      console.log(`[speech] speak() lang=${langCode} bcp47=${bcp47}`);
      queue.current = queue.current.filter((q) => q.langCode !== langCode);
      queue.current.push({ text, bcp47, langCode });
      drainQueue();
    },
    [drainQueue],
  );

  const speakQueued = useCallback(
    (items: { text: string; lang: string }[]) => {
      console.log(`[speech] speakQueued() ${items.length} items`);
      for (const { text, lang } of items) {
        const bcp47 = getBcp47(lang);
        queue.current = queue.current.filter((q) => q.langCode !== lang);
        queue.current.push({ text, bcp47, langCode: lang });
      }
      drainQueue();
    },
    [drainQueue],
  );

  const replay = useCallback(
    (text: string, langCode: string) => {
      console.log(`[speech] replay() lang=${langCode}`);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      queue.current = [];
      playingRef.current = false;
      setIsPlaying(false);
      setTimeout(() => speak(text, langCode), 50);
    },
    [speak],
  );

  return { isPlaying, speak, speakQueued, replay };
}
