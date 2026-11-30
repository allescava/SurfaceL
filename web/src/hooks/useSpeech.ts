import { useCallback, useEffect, useState } from "react";
import { SPEECH_LANG } from "../config";

export type SpeechSource = "input" | "output";

/** Text-to-speech with the browser's speechSynthesis. Clicking the active button stops it. */
export function useSpeech(language: string) {
  const [speaking, setSpeaking] = useState<SpeechSource | null>(null);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => () => { if (supported) window.speechSynthesis.cancel(); }, [supported]);

  const toggle = useCallback(
    (source: SpeechSource, text: string): boolean => {
      if (!supported) return false;
      const synth = window.speechSynthesis;
      synth.cancel();
      if (speaking === source || !text.trim()) {
        setSpeaking(null);
        return true;
      }
      const u = new SpeechSynthesisUtterance(text);
      const lang = SPEECH_LANG[language];
      if (lang) u.lang = lang;
      u.onend = u.onerror = () => setSpeaking((s) => (s === source ? null : s));
      setSpeaking(source);
      synth.speak(u);
      return true;
    },
    [language, speaking, supported],
  );

  return { speaking, toggle };
}
