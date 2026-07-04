import { useCallback, useEffect, useRef, useState } from "react";
import { getBcp47 } from "@/lib/languages";

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}
interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}

export function useSpeechRecognition(sourceLang: string) {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  const activeRef = useRef<SpeechRecognitionInstance | null>(null);
  const transcriptRef = useRef("");
  const stoppedRef = useRef(false);
  const resolverRef = useRef<((t: string | null) => void) | null>(null);
  const sourceLangRef = useRef(sourceLang);
  sourceLangRef.current = sourceLang;

  useEffect(() => {
    setSupported(!!(window.SpeechRecognition ?? window.webkitSpeechRecognition));
  }, []);

  const startInstance = useCallback((): SpeechRecognitionInstance | undefined => {
    const Ctor =
      typeof window !== "undefined"
        ? window.SpeechRecognition ?? window.webkitSpeechRecognition
        : undefined;
    if (!Ctor) return;

    const r = new Ctor();
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    // Use the selected source language so Chrome recognises it correctly
    r.lang = getBcp47(sourceLangRef.current) || navigator.language || "en-US";

    r.onstart = () => setIsRecording(true);

    r.onresult = (e: SpeechRecognitionEvent) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          transcriptRef.current += e.results[i][0].transcript + " ";
        }
      }
    };

    r.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      setError(`Mic error: ${e.error}`);
    };

    r.onend = () => {
      setIsRecording(false);
      if (stoppedRef.current) {
        const resolver = resolverRef.current;
        resolverRef.current = null;
        resolver?.(transcriptRef.current.trim() || null);
      } else {
        // Chrome auto-stopped (silence) — restart to keep listening
        setTimeout(() => {
          if (!stoppedRef.current) {
            const next = startInstance();
            if (next) activeRef.current = next;
          }
        }, 100);
      }
    };

    activeRef.current = r;
    try {
      r.start();
    } catch {
      setError("Could not start microphone — check browser permissions.");
    }
    return r;
  }, []);

  const start = useCallback(() => {
    if (activeRef.current) {
      try { activeRef.current.abort(); } catch { /* ignore */ }
      activeRef.current = null;
    }
    transcriptRef.current = "";
    stoppedRef.current = false;
    resolverRef.current = null;
    setError(null);
    startInstance();
  }, [startInstance]);

  const stop = useCallback((): Promise<string | null> => {
    return new Promise((resolve) => {
      const r = activeRef.current;
      if (!r) {
        resolve(transcriptRef.current.trim() || null);
        return;
      }
      stoppedRef.current = true;
      resolverRef.current = resolve;
      try {
        r.stop();
      } catch {
        resolverRef.current = null;
        resolve(transcriptRef.current.trim() || null);
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      stoppedRef.current = true;
      try { activeRef.current?.abort(); } catch { /* ignore */ }
    };
  }, []);

  return { isRecording, error, start, stop, supported };
}
