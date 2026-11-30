import { useEffect, useState } from "react";
import { errMessage, fetchAlternatives } from "../lib/api";
import type { AltRequest, Alternatives } from "../types";

interface Props {
  left: number;
  top: number;
  request: AltRequest;
  cache: Map<string, Alternatives>;
  onPickWord: (word: string) => void;
  onPickSentence: (sentence: string) => void;
}

type Load = { status: "loading" } | { status: "error"; message: string } | { status: "done"; data: Alternatives };

/** Dropdown under a clicked word: alternative words, then rephrasings of the sentence. */
export function AlternativesPopover(props: Props) {
  const { request, cache } = props;
  const key = JSON.stringify([request.sentence, request.word, request.language, request.style, request.provider.model]);
  const [load, setLoad] = useState<Load>(() => {
    const hit = cache.get(key);
    return hit ? { status: "done", data: hit } : { status: "loading" };
  });

  useEffect(() => {
    const hit = cache.get(key);
    if (hit) { setLoad({ status: "done", data: hit }); return; }
    setLoad({ status: "loading" });
    let alive = true;
    const c = new AbortController();
    fetchAlternatives(request, c.signal)
      .then((data) => { cache.set(key, data); if (alive) setLoad({ status: "done", data }); })
      .catch((e) => { if (alive) setLoad({ status: "error", message: errMessage(e) }); });
    return () => { alive = false; c.abort(); };
    // `request` is captured through key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, cache]);

  const words = load.status === "done" ? load.data.words.filter((w) => w !== request.word) : [];
  const sentences = load.status === "done" ? load.data.sentences.filter((s) => s !== request.sentence) : [];

  return (
    <div
      className="popover"
      style={{ left: props.left, top: props.top }}
      onMouseDown={(e) => e.preventDefault() /* keep the output's selection */}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="pop-list">
        {load.status === "loading" && <Skeleton rows={3} />}
        {load.status === "error" && <div className="pop-empty">{load.message}</div>}
        {load.status === "done" && <Options items={words} className="word" onPick={props.onPickWord} />}
      </div>
      <div className="pop-sep" />
      <div className="pop-title">Rephrase sentence</div>
      <div className="pop-list">
        {load.status === "loading" && <Skeleton rows={2} />}
        {load.status === "done" && <Options items={sentences} className="sentence" onPick={props.onPickSentence} />}
      </div>
    </div>
  );
}

function Options(props: { items: string[]; className: string; onPick: (v: string) => void }) {
  if (!props.items.length) return <div className="pop-empty">No alternatives found.</div>;
  return (
    <>
      {props.items.map((it) => (
        <button key={it} type="button" className={`pop-item ${props.className}`} onClick={() => props.onPick(it)}>
          {it}
        </button>
      ))}
    </>
  );
}

function Skeleton(props: { rows: number }) {
  return (
    <>
      {Array.from({ length: props.rows }, (_, i) => (
        <div key={i} className="pop-skel" style={{ width: `${70 - i * 14}%` }} />
      ))}
    </>
  );
}
