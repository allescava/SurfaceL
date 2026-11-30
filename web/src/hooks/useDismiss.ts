import { useEffect, useRef } from "react";

/**
 * Calls `onDismiss` on any click that reaches the document and on Escape.
 * Menus stop click propagation on themselves so clicks inside them don't dismiss.
 */
export function useDismiss(onDismiss: () => void) {
  const handler = useRef(onDismiss);
  handler.current = onDismiss;

  useEffect(() => {
    const onClick = () => handler.current();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") handler.current(); };
    const onResize = () => handler.current();
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, []);
}
