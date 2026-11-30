import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { LANGUAGES, languageLabel } from "../config";
import { cx } from "../lib/text";
import { ChevronDown, SearchIcon, SwapIcon } from "./icons";

interface Props {
  language: string;
  open: boolean;
  canAccept: boolean;
  onToggle: () => void;
  onSelect: (language: string) => void;
  onAccept: () => void;
}

/** Bar above the cards: target language picker + "Replace source with rephrased text". */
export function LanguageBar(props: Props) {
  return (
    <div className="langbar" onClick={(e) => e.stopPropagation()}>
      <div className="langbar-center">
        <button
          type="button"
          className="lang-btn"
          aria-haspopup="listbox"
          aria-expanded={props.open}
          onClick={props.onToggle}
        >
          <span>{languageLabel(props.language)}</span>
          <ChevronDown className="chev" />
        </button>
        <button
          type="button"
          className="swap-btn"
          title="Replace source with rephrased text"
          aria-label="Replace source with rephrased text"
          disabled={!props.canAccept}
          onClick={props.onAccept}
        >
          <SwapIcon />
        </button>
      </div>
      {props.open && <LanguagePanel current={props.language} onSelect={props.onSelect} />}
    </div>
  );
}

function LanguagePanel(props: { current: string; onSelect: (language: string) => void }) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(-1);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => search.current?.focus(), []);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LANGUAGES.filter(([, label]) => label.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    list.current?.querySelector(".kbd")?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => (c + 1) % items.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => (c <= 0 ? items.length - 1 : c - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); props.onSelect(items[Math.max(cursor, 0)]![0]); }
  };

  return (
    <div className="lang-panel">
      <label className="lp-search">
        <SearchIcon />
        <input
          ref={search}
          type="text"
          placeholder="Search languages"
          autoComplete="off"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setCursor(-1); }}
          onKeyDown={onKeyDown}
        />
      </label>
      <div className="lp-list" role="listbox" ref={list}>
        {items.length === 0 && <div className="lp-none">No results</div>}
        {items.map(([value, label], i) => (
          <button
            key={value || "detect"}
            type="button"
            role="option"
            aria-selected={value === props.current}
            className={cx("lp-item", value === props.current && "selected", i === cursor && "kbd")}
            onClick={() => props.onSelect(value)}
          >
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
