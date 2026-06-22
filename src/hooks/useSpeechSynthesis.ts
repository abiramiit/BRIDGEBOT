import { useCallback, useRef, useState } from "react";
import { getBcp47 } from "@/lib/languages";

export function useSpeechSynthesis() {
  const [isPlaying, setIsPlaying] = useState(false);
  const queueRef = useRef<{ text: string; lang: string }[]>([]);
  const playingRef = useRef(false);

  const playNext = useCallback(() => {
    if (playingRef.current) return;
    const next = queueRef.current.shift();
    if (!next) {
      setIsPlaying(false);
      return;
    }
    playingRef.current = true;
    setIsPlaying(true);
    const utter = new SpeechSynthesisUtterance(next.text);
    utter.lang = getBcp47(next.lang);
    utter.onend = () => {
      playingRef.current = false;
      playNext();
    };
    utter.onerror = () => {
      playingRef.current = false;
      playNext();
    };
    speechSynthesis.speak(utter);
  }, []);

  const speak = useCallback(
    (text: string, lang: string) => {
      queueRef.current.push({ text, lang });
      if (!playingRef.current) playNext();
    },
    [playNext],
  );

  return { isPlaying, speak };
}
