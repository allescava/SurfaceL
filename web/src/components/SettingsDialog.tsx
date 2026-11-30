import { useEffect, useState, type FormEvent } from "react";
import { PROVIDER_KINDS, PROVIDERS, isProviderKind, providerFrom } from "../config";
import type { ProviderKind, Settings } from "../types";
import { Modal } from "./ui";

interface Props {
  open: boolean;
  settings: Settings;
  onSave: (settings: Settings) => void;
  onClose: () => void;
}

/** Provider, API key and model. Keys and models are remembered per provider. */
export function SettingsDialog(props: Props) {
  const [kind, setKind] = useState<ProviderKind>("anthropic");
  const [key, setKey] = useState("");
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [showKey, setShowKey] = useState(false);

  const loadKind = (k: ProviderKind) => {
    setKind(k);
    setKey(props.settings.keys?.[k] ?? "");
    setModel(props.settings.models?.[k] || PROVIDERS[k].model);
  };

  useEffect(() => {
    if (!props.open) return;
    loadKind(providerFrom(props.settings).kind);
    setBaseUrl(props.settings.base_url || "");
    setShowKey(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.open]);

  const meta = PROVIDERS[kind];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    props.onSave({
      kind,
      keys: { ...props.settings.keys, [kind]: key.trim() },
      models: { ...props.settings.models, [kind]: model.trim() },
      base_url: meta.custom ? baseUrl.trim() : props.settings.base_url,
    });
  };

  return (
    <Modal open={props.open} onClose={props.onClose} title="Connect your AI model" narrow>
      <form onSubmit={submit}>
        <p className="m-lead muted">Your API key is stored only in this browser and is sent with each request to the AI provider you choose.</p>
        <label className="field">
          <span>Provider</span>
          <select value={kind} onChange={(e) => { if (isProviderKind(e.target.value)) loadKind(e.target.value); }}>
            {PROVIDER_KINDS.map((k) => <option key={k} value={k}>{PROVIDERS[k].label}</option>)}
          </select>
        </label>
        {meta.custom && (
          <label className="field">
            <span>Base URL (OpenAI-compatible)</span>
            <input type="url" placeholder="https://your-endpoint/v1" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
          </label>
        )}
        {!meta.noKey && (
          <label className="field">
            <span>API key</span>
            <div className="key-row">
              <input
                type={showKey ? "text" : "password"}
                autoComplete="off"
                placeholder="Paste your API key"
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
              <button type="button" className="btn" onClick={() => setShowKey((s) => !s)}>{showKey ? "Hide" : "Show"}</button>
            </div>
          </label>
        )}
        <label className="field">
          <span>Model</span>
          <input
            type="text"
            list="model-suggestions"
            placeholder={meta.models[0] ? `e.g. ${meta.models[0]}` : "Model ID"}
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
          <datalist id="model-suggestions">
            {meta.models.map((m) => <option key={m} value={m} />)}
          </datalist>
        </label>
        <p className="muted small">{meta.help}</p>
        <div className="m-actions">
          <button type="button" className="btn" onClick={props.onClose}>Cancel</button>
          <button type="submit" className="btn primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}
