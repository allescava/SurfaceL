import type { Pair, ProviderConfig, ProviderKind, ProviderMeta, Settings, StyleKind } from "./types";

export const MAX_CHARS = 10000;
export const DEBOUNCE_MS = 800;

export const LANGUAGES: readonly Pair[] = [
  ["", "Detect language"],
  ["Chinese (simplified)", "Chinese (simplified)"],
  ["Dutch", "Dutch"],
  ["English (American)", "English (American)"],
  ["English (British)", "English (British)"],
  ["French", "French"],
  ["German", "German"],
  ["Italian", "Italian"],
  ["Japanese", "Japanese"],
  ["Korean", "Korean"],
  ["Polish", "Polish"],
  ["Portuguese (Brazilian)", "Portuguese (Brazilian)"],
  ["Portuguese (European)", "Portuguese (European)"],
  ["Spanish", "Spanish"],
];

export const languageLabel = (v: string): string => (LANGUAGES.find(([x]) => x === v) ?? LANGUAGES[0]!)[1];

export const SPEECH_LANG: Record<string, string> = {
  "English (American)": "en-US", "English (British)": "en-GB", German: "de-DE", French: "fr-FR", Spanish: "es-ES",
  Italian: "it-IT", "Portuguese (Brazilian)": "pt-BR", "Portuguese (European)": "pt-PT", Dutch: "nl-NL",
  Polish: "pl-PL", Japanese: "ja-JP", Korean: "ko-KR", "Chinese (simplified)": "zh-CN",
};

export const STYLE_SETS: Record<StyleKind, { sub: string; items: readonly Pair[] }> = {
  style: {
    sub: "Select a writing style to rewrite your text",
    items: [["Simple", "Clear and easy to understand"], ["Business", "Professional and precise"], ["Academic", "Formal and scholarly"], ["Casual", "Relaxed and conversational"]],
  },
  tone: {
    sub: "Select a tone to rewrite your text",
    items: [["Enthusiastic", "Energetic and positive"], ["Friendly", "Warm and approachable"], ["Confident", "Assured and direct"], ["Diplomatic", "Tactful and considerate"]],
  },
};

export const styleKindOf = (v: string): StyleKind => (STYLE_SETS.tone.items.some(([n]) => n === v) ? "tone" : "style");

export const PROVIDERS: Record<ProviderKind, ProviderMeta> = {
  anthropic: {
    label: "Anthropic (Claude)", short: "Claude", model: "claude-opus-5-5",
    models: ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-fable-5-2"],
    help: "Create an API key in the Claude Console (platform.claude.com). Claude Pro/Max subscriptions used by Claude Code are separate and don't provide API keys.",
  },
  openai: { label: "OpenAI", short: "OpenAI", model: "", models: [], help: "Create a key at platform.openai.com/api-keys and enter any chat model ID." },
  openrouter: {
    label: "OpenRouter (any model)", short: "OpenRouter", model: "",
    models: ["anthropic/claude-opus-5-5", "anthropic/claude-sonnet-5-5"],
    help: "One key for hundreds of models. Create it at openrouter.ai/keys. Use IDs like anthropic/claude-sonnet-5-5.",
  },
  opencode: { label: "OpenCode Zen", short: "OpenCode", model: "", models: [], help: "Use your OpenCode Zen API key and a model ID from your Zen dashboard." },
  ollama: { label: "Ollama (local, no key)", short: "Ollama", model: "", models: [], noKey: true, help: "Runs models on your machine via http://localhost:11434. Works in the desktop app or when you run the server locally." },
  custom: { label: "Custom (OpenAI-compatible)", short: "Custom", model: "", models: [], custom: true, help: "Any endpoint that implements /chat/completions (LM Studio, vLLM, Groq, Together, Mistral…). API key is optional." },
};

export const PROVIDER_KINDS = Object.keys(PROVIDERS) as ProviderKind[];
export const isProviderKind = (k: string): k is ProviderKind => Object.hasOwn(PROVIDERS, k);

export const DEFAULT_SETTINGS: Settings = { kind: "anthropic", keys: {}, models: {}, base_url: "" };

export function providerFrom(s: Settings): ProviderConfig {
  const kind: ProviderKind = isProviderKind(s.kind) ? s.kind : "anthropic";
  return {
    kind,
    api_key: s.keys?.[kind] ?? "",
    model: s.models?.[kind] || PROVIDERS[kind].model,
    base_url: s.base_url || "",
  };
}

export function isConfigured(p: ProviderConfig): boolean {
  const meta = PROVIDERS[p.kind];
  if (!p.model) return false;
  if (meta.custom && !p.base_url) return false;
  return !!meta.noKey || !!meta.custom || !!p.api_key;
}
