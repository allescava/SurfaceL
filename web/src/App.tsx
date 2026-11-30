import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlternativesPopover } from "./components/AlternativesPopover";
import { Header, ProductTabs } from "./components/Header";
import { InputCard } from "./components/InputCard";
import { LanguageBar } from "./components/LanguageBar";
import { OutputCard } from "./components/OutputCard";
import { RulesDialog } from "./components/RulesDialog";
import { SettingsDialog } from "./components/SettingsDialog";
import { Sidebar } from "./components/Sidebar";
import { TermsDialog } from "./components/TermsDialog";
import { Toast } from "./components/ui";
import { DEFAULT_SETTINGS, PROVIDERS, isConfigured, providerFrom } from "./config";
import { useDismiss } from "./hooks/useDismiss";
import { useImprove } from "./hooks/useImprove";
import { usePersistentState } from "./hooks/usePersistentState";
import { useSpeech } from "./hooks/useSpeech";
import { useToast } from "./hooks/useToast";
import { cx, replaceRange, sentenceRange } from "./lib/text";
import type { Alternatives, ImproveParams, Settings, WordTarget } from "./types";

type Panel = "language" | "styles" | null;
type Dialog = "settings" | "terms" | "rules" | null;

export function App() {
  // Saved in the browser
  const [settings, setSettings] = usePersistentState<Settings>("settings", DEFAULT_SETTINGS);
  const [text, setText] = usePersistentState("text", "");
  const [language, setLanguage] = usePersistentState("language", "");
  const [style, setStyle] = usePersistentState("style", "");
  const [correctionsOnly, setCorrectionsOnly] = usePersistentState("corrOnly", false);
  const [terms, setTerms] = usePersistentState<string[]>("terms", []);
  const [rules, setRules] = usePersistentState("rules", "");
  const [showChanges, setShowChanges] = usePersistentState("showChanges", false);
  const [collapsed, setCollapsed] = usePersistentState("collapsed", false);

  const provider = useMemo(() => providerFrom(settings), [settings]);
  const configured = isConfigured(provider);
  const effectiveStyle = correctionsOnly ? "" : style;

  const params: ImproveParams = { provider, language, style: effectiveStyle, corrections_only: correctionsOnly, terms, rules };
  const improve = useImprove(params, text, configured);

  // UI state
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [dialog, setDialog] = useState<Dialog>(configured ? null : "settings");
  const [target, setTarget] = useState<WordTarget | null>(null);
  const altCache = useRef(new Map<string, Alternatives>());
  const toast = useToast();
  const speech = useSpeech(language);

  useDismiss(() => { setPanel(null); setTarget(null); });

  // New results invalidate the open popover and cached alternatives.
  useEffect(() => { setTarget(null); }, [improve.output, improve.base]);
  useEffect(() => { altCache.current.clear(); }, [improve.base]);

  /* ---------- actions ---------- */

  const pushUndo = (prev: string) => { if (prev) setUndoStack((s) => [...s, prev]); };

  const onClear = () => { pushUndo(text); setText(""); };

  const onUndo = () => {
    const prev = undoStack[undoStack.length - 1];
    if (prev === undefined) return;
    setUndoStack((s) => s.slice(0, -1));
    setText(prev);
  };

  const onAccept = () => {
    if (!improve.output) return;
    pushUndo(text);
    improve.acceptAsSource(improve.output);
    setText(improve.output);
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(improve.output);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: improve.output });
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast.show("Copied to clipboard");
  };

  const speak = (source: "input" | "output", value: string) => {
    if (!speech.toggle(source, value)) toast.show("Speech is not supported here");
  };

  const onStyle = (v: string) => { setStyle(v); setPanel(null); };

  const onCorrectionsOnly = (v: boolean) => { setCorrectionsOnly(v); setPanel(null); };

  const onToggleStyles = () => {
    if (correctionsOnly) { toast.show("Turn off “Corrections only” to use styles"); return; }
    setTarget(null);
    setPanel((p) => (p === "styles" ? null : "styles"));
  };

  const onSaveSettings = (s: Settings) => {
    setSettings(s);
    setDialog(null);
    toast.show("AI settings saved");
  };

  const openSettings = useCallback(() => { setPanel(null); setTarget(null); setDialog("settings"); }, []);

  /* ---------- alternatives ---------- */

  const altRequest = useMemo(() => {
    if (!target) return null;
    const [ss, se] = sentenceRange(improve.output, target.start);
    return { ss, se, req: { provider, sentence: improve.output.slice(ss, se), word: target.word, language, style: effectiveStyle } };
  }, [target, improve.output, provider, language, effectiveStyle]);

  const onWordClick = (t: WordTarget) => {
    setPanel(null);
    setTarget((cur) => (cur && cur.start === t.start ? null : t));
  };

  /* ---------- render ---------- */

  return (
    <>
      <Header
        connected={configured}
        label={configured ? `${PROVIDERS[provider.kind].short} · ${provider.model}` : "Connect AI model"}
        onOpenSettings={openSettings}
      />

      <main className="page">
        <ProductTabs />

        <div className={cx("workspace", collapsed && "collapsed")}>
          <div className="editor">
            <LanguageBar
              language={language}
              open={panel === "language"}
              canAccept={!!improve.output && improve.output !== text}
              onToggle={() => { setTarget(null); setPanel((p) => (p === "language" ? null : "language")); }}
              onSelect={(l) => { setLanguage(l); setPanel(null); }}
              onAccept={onAccept}
            />

            <div className="panes">
              <InputCard
                text={text}
                canUndo={undoStack.length > 0}
                speaking={speech.speaking === "input"}
                onChange={(t) => { setText(t); setTarget(null); }}
                onClear={onClear}
                onUndo={onUndo}
                onSpeak={() => speak("input", text)}
              />
              <OutputCard
                base={improve.base}
                output={improve.output}
                error={improve.error}
                configured={configured}
                pending={improve.pending}
                showChanges={showChanges}
                activeStart={target?.start ?? null}
                speaking={speech.speaking === "output"}
                onWordClick={onWordClick}
                onEdit={improve.setOutput}
                onEditStart={() => setTarget(null)}
                onCopy={() => void onCopy()}
                onSpeak={() => speak("output", improve.output)}
                onOpenSettings={openSettings}
              />
            </div>
          </div>

          <Sidebar
            collapsed={collapsed}
            correctionsOnly={correctionsOnly}
            style={style}
            stylesOpen={panel === "styles"}
            showChanges={showChanges}
            hasOutput={!!improve.output}
            rulesOn={!!rules.trim()}
            termsCount={terms.length}
            onToggleCollapsed={() => setCollapsed((c) => !c)}
            onCorrectionsOnly={onCorrectionsOnly}
            onToggleStyles={onToggleStyles}
            onStyle={onStyle}
            onShowChanges={setShowChanges}
            onOpenRules={() => setDialog("rules")}
            onOpenTerms={() => setDialog("terms")}
          />
        </div>
      </main>

      {target && altRequest && (
        <AlternativesPopover
          left={target.left}
          top={target.top}
          request={altRequest.req}
          cache={altCache.current}
          onPickWord={(w) => improve.setOutput(replaceRange(improve.output, target.start, target.start + target.word.length, w))}
          onPickSentence={(s) => improve.setOutput(replaceRange(improve.output, altRequest.ss, altRequest.se, s))}
        />
      )}

      <SettingsDialog open={dialog === "settings"} settings={settings} onSave={onSaveSettings} onClose={() => setDialog(null)} />
      <TermsDialog open={dialog === "terms"} terms={terms} onChange={setTerms} onClose={() => setDialog(null)} />
      <RulesDialog
        open={dialog === "rules"}
        rules={rules}
        onSave={(r) => { setRules(r); setDialog(null); }}
        onClose={() => setDialog(null)}
      />
      <Toast message={toast.message} />
    </>
  );
}
