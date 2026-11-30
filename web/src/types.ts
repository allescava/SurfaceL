export type ProviderKind = "anthropic" | "openai" | "openrouter" | "opencode" | "ollama" | "custom";
export type StyleKind = "style" | "tone";
export type Pair = readonly [string, string];

export interface ProviderMeta {
  label: string;
  short: string;
  model: string;
  models: string[];
  help: string;
  noKey?: boolean;
  custom?: boolean;
}

/** What is saved in the browser. Keys and models are remembered per provider. */
export interface Settings {
  kind: string;
  keys: Record<string, string>;
  models: Record<string, string>;
  base_url: string;
}

/** What the server needs to call the provider. */
export interface ProviderConfig {
  kind: ProviderKind;
  api_key: string;
  model: string;
  base_url: string;
}

export interface ImproveParams {
  provider: ProviderConfig;
  language: string;
  style: string;
  corrections_only: boolean;
  terms: string[];
  rules: string;
}

export interface ImproveRequest extends ImproveParams {
  text: string;
}

export interface ImproveResponse {
  text: string;
}

export interface Alternatives {
  words: string[];
  sentences: string[];
}

export interface AltRequest {
  provider: ProviderConfig;
  sentence: string;
  word: string;
  language: string;
  style: string;
}

/** A clicked word in the output, with where to show the popover. */
export interface WordTarget {
  start: number;
  word: string;
  left: number;
  top: number;
}

export interface ApiFailure {
  message: string;
  status: number;
}
