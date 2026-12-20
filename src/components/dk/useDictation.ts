"use client";

// RR-489 · optional: the browser's own speech recognition (Danish) writes down what the learner says, so the
// existing AI feedback can read it. Off until the learner switches it on, because the browser sends the sound to its own
// speech service (Google in Chrome); the page says so next to the switch. Not every browser has it: then `supported` is
// false and the learner types instead. No key, no cost, nothing goes to AlmiDanish's server.
import { useCallback, useEffect, useRef, useState } from "react";

interface RecResult { isFinal: boolean; 0: { transcript: string } }
interface Rec { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { resultIndex: number; results: ArrayLike<RecResult> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error?: string }) => void) | null; start(): void; stop(): void }
type RecCtor = new () => Rec;
const ctor = (): RecCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export function useDictation(onText: (t: string) => void) {
  const [supported, setSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Rec | null>(null);
  const wanted = useRef(false);
  const give = useRef(onText);
  useEffect(() => { give.current = onText; }, [onText]);
  useEffect(() => {
    const t = setTimeout(() => setSupported(Boolean(ctor())), 0);
    return () => { clearTimeout(t); wanted.current = false; rec.current?.stop(); };
  }, []);

  const stop = useCallback(() => { wanted.current = false; rec.current?.stop(); }, []);
  const start = useCallback(() => {
    const C = ctor();
    if (!C) return;
    setError(null);
    const r = new C();
    r.lang = "da-DK"; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) give.current(e.results[i][0].transcript.trim()); };
    r.onerror = (e) => { if (e.error === "no-speech") return; wanted.current = false; setError("The browser could not write down your words. You can type them instead."); };
    r.onend = () => { if (wanted.current) try { r.start(); } catch { wanted.current = false; } }; // the browser stops after a silence
    rec.current = r;
    wanted.current = true;
    try { r.start(); } catch { wanted.current = false; }
  }, []);
  return { supported, error, start, stop };
}
