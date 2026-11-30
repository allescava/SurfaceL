import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "../lib/text";
import { CloseIcon } from "./icons";

/** DeepL-style switch. */
export function Toggle(props: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <input
      type="checkbox"
      className="toggle"
      checked={props.checked}
      disabled={props.disabled}
      onChange={(e) => props.onChange(e.target.checked)}
    />
  );
}

export function IconButton(props: {
  title: string;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cx("icon-btn", props.active && "on", props.className)}
      title={props.title}
      aria-label={props.title}
      disabled={props.disabled}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

/** Native <dialog> driven by the `open` prop. Closes on backdrop click and Escape. */
export function Modal(props: { open: boolean; onClose: () => void; title: string; narrow?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (props.open && !d.open) {
      d.showModal();
      // showModal() focuses the first button (Close); move focus to the field marked data-autofocus.
      d.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!props.open && d.open) d.close();
  }, [props.open]);

  return (
    <dialog
      ref={ref}
      className={cx("modal", props.narrow && "narrow")}
      onClose={props.onClose}
      onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}
    >
      {props.open && (
        <>
          <div className="m-head">
            <span className="m-title">{props.title}</span>
            <IconButton title="Close" className="sm" onClick={props.onClose}><CloseIcon /></IconButton>
          </div>
          {props.children}
        </>
      )}
    </dialog>
  );
}

export function Toast(props: { message: string | null }) {
  return props.message ? <div className="toast">{props.message}</div> : null;
}
