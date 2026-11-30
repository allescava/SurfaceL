import { useState } from "react";
import { MAX_CHARS } from "../config";
import { cx } from "../lib/text";
import { CloseIcon, SpeakerIcon, UndoIcon } from "./icons";
import { IconButton } from "./ui";

interface Props {
  text: string;
  canUndo: boolean;
  speaking: boolean;
  onChange: (text: string) => void;
  onClear: () => void;
  onUndo: () => void;
  onSpeak: () => void;
}

/** Left card: the user's own text. */
export function InputCard(props: Props) {
  const [focused, setFocused] = useState(false);
  const n = props.text.length;

  return (
    <section className={cx("card input-card", focused && "focused")}>
      <div className="input-wrap">
        <textarea
          id="input"
          aria-label="Your text"
          spellCheck={false}
          maxLength={MAX_CHARS}
          autoFocus
          value={props.text}
          onChange={(e) => props.onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {n === 0 && (
          <div className="placeholder" aria-hidden="true">
            <div className="ph-main">Type or paste text to see ideas for improvement.</div>
            <div className="ph-sub">Click any word for alternatives or to rephrase a sentence.</div>
          </div>
        )}
        {n > 0 && (
          <IconButton title="Delete source text" className="clear" onClick={props.onClear}>
            <CloseIcon />
          </IconButton>
        )}
      </div>
      <div className="card-foot">
        <div className="foot-group">
          {n > 0 && (
            <IconButton title="Listen" active={props.speaking} onClick={props.onSpeak}>
              <SpeakerIcon />
            </IconButton>
          )}
          {props.canUndo && (
            <IconButton title="Undo" onClick={props.onUndo}>
              <UndoIcon />
            </IconButton>
          )}
        </div>
        {n > 0 && (
          <span className={cx("counter", n >= MAX_CHARS && "over")}>
            {n.toLocaleString("en-US")} / {MAX_CHARS.toLocaleString("en-US")}
          </span>
        )}
      </div>
    </section>
  );
}
