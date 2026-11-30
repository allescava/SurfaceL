import { useMemo, useRef, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { buildTokens } from "../lib/diff";
import { cx } from "../lib/text";
import type { ApiFailure, WordTarget } from "../types";
import { CopyIcon, SpeakerIcon } from "./icons";
import { IconButton } from "./ui";

const POPOVER_WIDTH = 360;

interface Props {
  base: string;
  output: string;
  error: ApiFailure | null;
  configured: boolean;
  pending: boolean;
  showChanges: boolean;
  activeStart: number | null;
  speaking: boolean;
  onWordClick: (target: WordTarget) => void;
  onEdit: (output: string) => void;
  onEditStart: () => void;
  onCopy: () => void;
  onSpeak: () => void;
  onOpenSettings: () => void;
}

/** Right card: improved text with highlighted changes. Editable, like DeepL. */
export function OutputCard(props: Props) {
  const { tokens, changes } = useMemo(() => buildTokens(props.base, props.output), [props.base, props.output]);
  const edited = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const has = !!props.output;

  /** Push manual edits up to the parent (which re-renders the diff). */
  const commit = () => {
    if (!edited.current || !box.current) return;
    edited.current = false;
    props.onEdit(box.current.innerText.replace(/\n$/, ""));
  };

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!has) return;
    // After manual edits, re-sync the highlighted tokens before looking up the clicked word.
    if (edited.current) flushSync(commit);
    const tok = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".output .tok.word");
    if (!tok) return;
    e.stopPropagation();
    const r = tok.getBoundingClientRect();
    const maxLeft = window.scrollX + document.documentElement.clientWidth - POPOVER_WIDTH - 16;
    props.onWordClick({
      start: Number(tok.dataset.start),
      word: tok.textContent ?? "",
      left: Math.max(window.scrollX + 16, Math.min(r.left + window.scrollX, maxLeft)),
      top: r.bottom + window.scrollY + 8,
    });
  };

  return (
    <section className="card output-card">
      <div className="output-wrap">
        {props.error ? (
          <div className="output">
            <div className="error-box">
              {props.error.message}
              {(props.error.status === 401 || props.error.status === 403 || /key|model/i.test(props.error.message)) && (
                <>
                  <br />
                  <button type="button" className="btn" onClick={props.onOpenSettings}>Open AI settings</button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div
            // Remount whenever the text changes so React never patches DOM the user has edited.
            key={`${props.base}\u0000${props.output}`}
            ref={box}
            className={cx("output", props.showChanges && "show-changes", props.pending && has && "stale")}
            aria-live="polite"
            spellCheck={false}
            contentEditable={has ? "plaintext-only" : false}
            suppressContentEditableWarning
            onInput={() => { edited.current = true; props.onEditStart(); }}
            onBlur={commit}
            onClick={onClick}
          >
            {tokens.map((tk, i) => (
              <span
                key={i}
                data-start={tk.start}
                className={cx(
                  "tok",
                  tk.op === "del" && "del",
                  tk.op === "ins" && "ins",
                  tk.word && tk.op !== "del" && "word",
                  tk.space && "ws",
                  tk.start === props.activeStart && tk.op !== "del" && "active",
                )}
              >
                {tk.t}
              </span>
            ))}
          </div>
        )}

        {!has && !props.error && !props.configured && (
          <div className="empty">
            <p>Connect your own AI model to start getting ideas for improvement.</p>
            <button type="button" className="btn primary" onClick={props.onOpenSettings}>Connect AI model</button>
          </div>
        )}
        {props.pending && (
          <div className="loading"><span /><span /><span /></div>
        )}
      </div>

      {has && (
        <div className="card-foot">
          <div className="foot-group">
            <IconButton title="Listen" active={props.speaking} onClick={props.onSpeak}><SpeakerIcon /></IconButton>
            <span className="changes">{changes === 0 ? "No changes" : changes === 1 ? "1 change" : `${changes} changes`}</span>
          </div>
          <div className="foot-group">
            <IconButton title="Copy to clipboard" onClick={props.onCopy}><CopyIcon /></IconButton>
          </div>
        </div>
      )}
    </section>
  );
}
