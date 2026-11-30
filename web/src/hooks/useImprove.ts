import { useCallback, useEffect, useRef, useState } from "react";
import { DEBOUNCE_MS } from "../config";
import { errMessage, errStatus, improveText, isAbort } from "../lib/api";
import type { ApiFailure, ImproveParams } from "../types";

interface Result {
  /** Improved text (may include picked alternatives and manual edits). */
  output: string;
  /** The user text the output was produced from (diff baseline). */
  base: string;
}

const EMPTY: Result = { output: "", base: "" };

/**
 * Sends the text to /api/improve while the user types (debounced),
 * and immediately when language, style or other options change.
 */
export function useImprove(params: ImproveParams, text: string, enabled: boolean) {
  const [result, setResult] = useState<Result>(EMPTY);
  const [error, setError] = useState<ApiFailure | null>(null);
  const [pending, setPending] = useState(false);

  const lastKey = useRef("");
  const lastText = useRef<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const reqId = useRef(0);

  const paramsKey = JSON.stringify(params);

  const cancelInFlight = () => {
    controller.current?.abort();
    reqId.current++;
  };

  useEffect(() => {
    if (!text.trim() || !enabled) {
      cancelInFlight();
      lastKey.current = "";
      lastText.current = text;
      setResult(EMPTY);
      setError(null);
      setPending(false);
      return;
    }
    const body = { ...params, text };
    const key = JSON.stringify(body);
    if (key === lastKey.current) {
      cancelInFlight();
      setPending(false);
      return;
    }
    const typing = lastText.current !== null && lastText.current !== text;
    lastText.current = text;
    setPending(true);

    const timer = window.setTimeout(async () => {
      controller.current?.abort();
      const c = new AbortController();
      controller.current = c;
      const id = ++reqId.current;
      try {
        const r = await improveText(body, c.signal);
        if (id !== reqId.current) return;
        lastKey.current = key;
        setResult({ output: r.text || "", base: text });
        setError(null);
      } catch (e) {
        if (isAbort(e) || id !== reqId.current) return;
        setResult(EMPTY);
        setError({ message: errMessage(e), status: errStatus(e) });
      } finally {
        if (id === reqId.current) setPending(false);
      }
    }, typing ? DEBOUNCE_MS : 0);
    return () => clearTimeout(timer);
    // `params` is captured through paramsKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, paramsKey, enabled]);

  /** Replace the improved text (alternatives picked, manual edits). */
  const setOutput = useCallback((output: string) => setResult((r) => ({ ...r, output })), []);

  /** The user accepted `newText` as their own text: no new request is needed for it. */
  const acceptAsSource = useCallback(
    (newText: string) => {
      cancelInFlight();
      lastKey.current = JSON.stringify({ ...params, text: newText });
      lastText.current = newText;
      setResult({ output: newText, base: newText });
      setPending(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paramsKey],
  );

  return { ...result, error, pending, setOutput, acceptAsSource };
}
