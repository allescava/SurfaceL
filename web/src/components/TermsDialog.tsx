import { useState, type FormEvent } from "react";
import { CloseIcon } from "./icons";
import { Modal } from "./ui";

interface Props {
  open: boolean;
  terms: string[];
  onChange: (terms: string[]) => void;
  onClose: () => void;
}

/** Words and phrases that must never be edited. */
export function TermsDialog(props: Props) {
  const [draft, setDraft] = useState("");

  const add = (e: FormEvent) => {
    e.preventDefault();
    const t = draft.trim();
    if (t && !props.terms.includes(t)) props.onChange([...props.terms, t]);
    setDraft("");
  };

  return (
    <Modal open={props.open} onClose={props.onClose} title="Terms">
      <p className="m-lead">Add a word or phrase to this list to ensure that it's never edited</p>
      <form className="term-form" onSubmit={add}>
        <input
          type="text"
          placeholder="Type word or phrase"
          autoComplete="off"
          maxLength={100}
          data-autofocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="btn" disabled={!draft.trim()}>Add</button>
      </form>
      <div className="m-divider" />
      {props.terms.length > 0 ? (
        <div className="term-list">
          {props.terms.map((t) => (
            <span key={t} className="term-chip">
              {t}
              <button type="button" title="Remove" onClick={() => props.onChange(props.terms.filter((x) => x !== t))}>
                <CloseIcon />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="m-empty">
          Any word or phrase on this list will not be changed or removed in texts improved by SurfaceL Write. Terms are case-sensitive.
        </p>
      )}
    </Modal>
  );
}
