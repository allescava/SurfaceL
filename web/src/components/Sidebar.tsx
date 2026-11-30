import type { ReactNode } from "react";
import { cx } from "../lib/text";
import { BookIcon, ChevronDown, CorrectionsIcon, EyeIcon, PanelIcon, QuotesIcon, StylesIcon } from "./icons";
import { StylesDropdown } from "./StylesDropdown";
import { Toggle } from "./ui";

interface Props {
  collapsed: boolean;
  correctionsOnly: boolean;
  style: string;
  stylesOpen: boolean;
  showChanges: boolean;
  hasOutput: boolean;
  rulesOn: boolean;
  termsCount: number;
  onToggleCollapsed: () => void;
  onCorrectionsOnly: (v: boolean) => void;
  onToggleStyles: () => void;
  onStyle: (style: string) => void;
  onShowChanges: (v: boolean) => void;
  onOpenRules: () => void;
  onOpenTerms: () => void;
}

/** "Editing tools" and "Customizations" panel on the right. */
export function Sidebar(props: Props) {
  return (
    <aside className="sidebar">
      <button
        type="button"
        className="side-btn"
        title={props.collapsed ? "Expand side panel" : "Collapse side panel"}
        aria-label={props.collapsed ? "Expand side panel" : "Collapse side panel"}
        onClick={props.onToggleCollapsed}
      >
        <PanelIcon />
      </button>

      <div className="sb-body">
        <div className="sb-label">Editing tools</div>

        <ToggleRow icon={<CorrectionsIcon className="sb-ico" />} label="Corrections only" checked={props.correctionsOnly} onChange={props.onCorrectionsOnly} />

        <div className="sb-anchor" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={cx("sb-row", props.correctionsOnly && "disabled", !!props.style && !props.correctionsOnly && "has-value")}
            title={props.correctionsOnly ? "Turn off “Corrections only” to use styles" : undefined}
            aria-haspopup="listbox"
            aria-expanded={props.stylesOpen}
            onClick={props.onToggleStyles}
          >
            <StylesIcon className="sb-ico" />
            <span className="sb-text">Styles</span>
            <span className="sb-val">{props.correctionsOnly ? "Off" : props.style || "None set"}</span>
            <ChevronDown className="sb-chev" />
          </button>
          {props.stylesOpen && <StylesDropdown value={props.style} onSelect={props.onStyle} />}
        </div>

        <ToggleRow
          icon={<EyeIcon className="sb-ico" />}
          label="Show changes"
          checked={props.showChanges}
          disabled={!props.hasOutput}
          onChange={props.onShowChanges}
        />

        <div className="sb-label second">Customizations</div>

        <button type="button" className="sb-row" onClick={props.onOpenRules}>
          <QuotesIcon className="sb-ico" />
          <span className="sb-text">Style rules</span>
          {props.rulesOn && <span className="sb-badge">On</span>}
        </button>
        <button type="button" className="sb-row" onClick={props.onOpenTerms}>
          <BookIcon className="sb-ico" />
          <span className="sb-text">Terms</span>
          {props.termsCount > 0 && <span className="sb-count">{props.termsCount}</span>}
        </button>
      </div>
    </aside>
  );
}

function ToggleRow(props: { icon: ReactNode; label: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={cx("sb-row", props.disabled && "disabled")}>
      {props.icon}
      <span className="sb-text">{props.label}</span>
      <Toggle checked={props.checked} disabled={props.disabled} onChange={props.onChange} />
    </label>
  );
}
