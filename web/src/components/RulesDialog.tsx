import { useEffect, useState } from "react";
import { Modal } from "./ui";

interface Props {
  open: boolean;
  rules: string;
  onSave: (rules: string) => void;
  onClose: () => void;
}

/** Free-text style rules that the AI always follows. */
export function RulesDialog(props: Props) {
  const [draft, setDraft] = useState(props.rules);
  useEffect(() => { if (props.open) setDraft(props.rules); }, [props.open, props.rules]);

  return (
    <Modal open={props.open} onClose={props.onClose} title="Style rules" narrow>
      <p className="m-lead">Rules that are always applied when your text is improved, one per line.</p>
      <textarea
        className="rules-input"
        maxLength={2000}
        data-autofocus
        placeholder={"Use the Oxford comma\nWrite numbers below ten as words\nAvoid exclamation marks"}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className="m-actions">
        <button type="button" className="btn" onClick={() => setDraft("")}>Clear</button>
        <button type="button" className="btn primary" onClick={() => props.onSave(draft)}>Save</button>
      </div>
    </Modal>
  );
}
