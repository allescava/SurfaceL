import { useState } from "react";
import { STYLE_SETS, styleKindOf } from "../config";
import { cx } from "../lib/text";
import type { Pair, StyleKind } from "../types";

interface Props {
  value: string;
  onSelect: (style: string) => void;
}

/** Dropdown under "Styles": pick a Style or a Tone (one at a time). */
export function StylesDropdown(props: Props) {
  const [tab, setTab] = useState<StyleKind>(props.value ? styleKindOf(props.value) : "style");
  const current = props.value && styleKindOf(props.value) === tab ? props.value : "";
  const labelFor = (kind: StyleKind) => (props.value && styleKindOf(props.value) === kind ? props.value : "None");
  const options: Pair[] = [["", ""], ...STYLE_SETS[tab].items];

  return (
    <div className="styles-pop" onClick={(e) => e.stopPropagation()}>
      <div className="seg">
        {(["style", "tone"] as const).map((kind) => (
          <button key={kind} type="button" className={cx("seg-card", tab === kind && "active")} onClick={() => setTab(kind)}>
            <span className="radio" />
            <span>
              <b>{kind === "style" ? "Style" : "Tone"}</b>
              <small>{labelFor(kind)}</small>
            </span>
          </button>
        ))}
      </div>
      <p className="sp-sub">{STYLE_SETS[tab].sub}</p>
      <div className="opt-list" role="listbox">
        {options.map(([name, desc]) => (
          <button
            key={name || "none"}
            type="button"
            role="option"
            aria-selected={name === current}
            className={cx("opt", name === current && "selected")}
            onClick={() => props.onSelect(name)}
          >
            <span>
              {name || "None"}
              {desc && <small>{desc}</small>}
            </span>
          </button>
        ))}
      </div>
      <button type="button" className="btn block" onClick={() => props.onSelect("")}>Reset</button>
    </div>
  );
}
