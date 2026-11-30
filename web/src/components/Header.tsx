import { cx } from "../lib/text";
import { Logo, WandIcon } from "./icons";

export function Header(props: { connected: boolean; label: string; onOpenSettings: () => void }) {
  return (
    <header className="topbar">
      <a className="brand" href="/">
        <Logo className="logo" />
        <span className="brand-name">SurfaceL</span>
      </a>
      <div className="top-actions">
        <button type="button" className={cx("ai-btn", props.connected && "connected")} title="AI model settings" onClick={props.onOpenSettings}>
          <span className="ai-dot" />
          <span>{props.label}</span>
        </button>
      </div>
    </header>
  );
}

export function ProductTabs() {
  return (
    <nav className="tabs">
      <button type="button" className="tab active">
        <WandIcon />
        SurfaceL Write
      </button>
    </nav>
  );
}
