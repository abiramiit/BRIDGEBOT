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

export function useSpeechRecognition(lang: string) {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  const langRef = useRef(lang);
  const sessionRef = useRef(0);           // increments each start() — stale onend checks this
  const transcriptRef = useRef("");
  const resolverRef = useRef<((t: string | null) => void) | null>(null);
  const activeRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    setSupported(!!(window.SpeechRecognition ?? window.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    langRef.current = lang;
    if (activeRef.current) activeRef.current.lang = getBcp47(lang);
  }, [lang]);

  const start = useCallback(() => {
    const Ctor =
      typeof window !== "undefined"
        ? window.SpeechRecognition ?? window.webkitSpeechRecognition
        : undefined;
    if (!Ctor) {
      setError("Speech recognition not supported. Use Chrome or Edge.");
      return;
    }

    // Abort any existing instance cleanly
    if (activeRef.current) {
      try { activeRef.current.abort(); } catch { /* ignore */ }
      activeRef.current = null;
    }

    const session = ++sessionRef.current;
    transcriptRef.current = "";
    resolverRef.current = null;
    setError(null);

    const r = new Ctor();
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.lang = getBcp47(langRef.current);

    r.onstart = () => setIsRecording(true);

    r.onresult = (e: SpeechRecognitionEvent) => {
      if (sessionRef.current !== session) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          transcriptRef.current += e.results[i][0].transcript + " ";
        }
      }
    };

    r.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (sessionRef.current !== session) return;
      // no-speech / aborted are expected — Chrome auto-restarts below via onend
      if (e.error === "no-speech" || e.error === "aborted") return;
      setError(`Mic error: ${e.error}`);
    };

    r.onend = () => {
      if (sessionRef.current !== session) return; // stale — ignore
      setIsRecording(false);

      const resolver = resolverRef.current;
      if (resolver) {
        // User tapped stop — resolve with captured text
        resolverRef.current = null;
        resolver(transcriptRef.current.trim() || null);
      } else {
        // Chrome auto-stopped due to silence — restart to keep listening
        try {
          r.start();
          setIsRecording(true);
        } catch { /* page navigated away or mic revoked */ }
      }
    };

    activeRef.current = r;
    try {
      r.start();
    } catch (e) {
      setError("Could not start microphone — check browser permissions.");
    }
  }, []);

  const stop = useCallback((): Promise<string | null> => {
    return new Promise((resolve) => {
      const r = activeRef.current;
      if (!r) return resolve(null);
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
      sessionRef.current++; // invalidate any pending onend
      try { activeRef.current?.abort(); } catch { /* ignore */ }
    };
  }, []);

  return { isRecording, error, start, stop, supported };
}
