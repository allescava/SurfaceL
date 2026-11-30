"use strict";

/* ===================== Config ===================== */

const MAX_CHARS = 10000;
const DEBOUNCE_MS = 800;

const LANGUAGES = [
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

const STYLE_SETS = {
  style: {
    sub: "Select a writing style to rewrite your text",
    items: [["Simple", "Clear and easy to understand"], ["Business", "Professional and precise"], ["Academic", "Formal and scholarly"], ["Casual", "Relaxed and conversational"]],
  },
  tone: {
    sub: "Select a tone to rewrite your text",
    items: [["Enthusiastic", "Energetic and positive"], ["Friendly", "Warm and approachable"], ["Confident", "Assured and direct"], ["Diplomatic", "Tactful and considerate"]],
  },
};
const kindOf = (v) => (STYLE_SETS.tone.items.some(([n]) => n === v) ? "tone" : "style");

const PROVIDERS = {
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

/* ===================== Storage (best effort) ===================== */

const store = {
  // Falls back to the old "inkwell." keys so saved settings survive the rename.
  get(k, d) { try { const v = localStorage.getItem("surfacel." + k) ?? localStorage.getItem("inkwell." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("surfacel." + k, JSON.stringify(v)); } catch {} },
};

/* ===================== Elements & state ===================== */

const $ = (s) => document.querySelector(s);
const el = {
  workspace: $("#workspace"), input: $("#input"), inputCard: $("#inputCard"), placeholder: $("#placeholder"),
  output: $("#output"), empty: $("#empty"), emptyText: $("#emptyText"), setupBtn: $("#setupBtn"), loading: $("#loading"),
  counter: $("#counter"), clear: $("#clearBtn"), undo: $("#undoBtn"), speakIn: $("#speakIn"), speakOut: $("#speakOut"),
  accept: $("#acceptBtn"), copy: $("#copyBtn"), changes: $("#changes"),
  langBtn: $("#langBtn"), langLabel: $("#langLabel"), langPanel: $("#langPanel"), langSearch: $("#langSearch"), langList: $("#langList"), outFoot: $("#outFoot"),
  collapse: $("#collapseBtn"), corrOnly: $("#corrOnly"), stylesBtn: $("#stylesBtn"), styleVal: $("#styleVal"),
  showChanges: $("#showChanges"), showChangesRow: $("#showChangesRow"),
  rulesBtn: $("#rulesBtn"), rulesBadge: $("#rulesBadge"), termsBtn: $("#termsBtn"), termsBadge: $("#termsBadge"),
  popover: $("#popover"), popWords: $("#popWords"), popSentences: $("#popSentences"),
  stylesPop: $("#stylesPop"), stylesSub: $("#stylesSub"), stylesList: $("#stylesList"), stylesReset: $("#stylesReset"),
  segStyle: $("#segStyle"), segTone: $("#segTone"),
  termsModal: $("#termsModal"), termForm: $("#termForm"), termInput: $("#termInput"), termAdd: $("#termAdd"), termList: $("#termList"), termEmpty: $("#termEmpty"),
  rulesModal: $("#rulesModal"), rulesInput: $("#rulesInput"), rulesSave: $("#rulesSave"), rulesClear: $("#rulesClear"),
  settings: $("#settings"), settingsForm: $("#settingsForm"), sProvider: $("#sProvider"), sKey: $("#sKey"), sKeyWrap: $("#sKeyWrap"),
  sKeyToggle: $("#sKeyToggle"), sModel: $("#sModel"), sModelList: $("#sModelList"), sBase: $("#sBase"), sBaseWrap: $("#sBaseWrap"), sHelp: $("#sHelp"),
  aiBtn: $("#aiBtn"), aiLabel: $("#aiLabel"), toast: $("#toast"),
};

const state = {
  settings: store.get("settings", { kind: "anthropic", keys: {}, models: {}, base_url: "" }),
  language: store.get("language", ""),
  style: store.get("style", ""),
  corrOnly: store.get("corrOnly", false),
  terms: store.get("terms", []),
  rules: store.get("rules", ""),
  styleTab: "style",
  output: "", base: "", lastKey: "",
  reqId: 0, controller: null, timer: 0,
  undo: [], altCache: new Map(), altReq: 0, activeTok: null, editedOut: false,
};

function provider() {
  const s = state.settings;
  const meta = PROVIDERS[s.kind] || PROVIDERS.anthropic;
  return {
    kind: PROVIDERS[s.kind] ? s.kind : "anthropic",
    api_key: (s.keys && s.keys[s.kind]) || "",
    model: (s.models && s.models[s.kind]) || meta.model,
    base_url: s.base_url || "",
  };
}

function isConfigured() {
  const p = provider();
  const meta = PROVIDERS[p.kind];
  if (!p.model) return false;
  if (meta.custom && !p.base_url) return false;
  return meta.noKey || meta.custom || !!p.api_key;
}

/* ===================== API ===================== */

async function api(path, body, signal) {
  const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
  const j = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) { const e = new Error(j.error || `HTTP ${r.status}`); e.status = r.status; throw e; }
  return j;
}

/* ===================== Diff (word-level LCS) ===================== */

const TOKEN_RE = /\s+|[\p{L}\p{N}_]+(?:['’\-][\p{L}\p{N}_]+)*|[^\s]/gu;
const tokenize = (s) => s.match(TOKEN_RE) || [];
const isWord = (t) => /[\p{L}\p{N}]/u.test(t);
const isSpace = (t) => /^\s+$/.test(t);

function diff(aText, bText) {
  const a = tokenize(aText), b = tokenize(bText);
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const A = a.slice(pre, a.length - suf), B = b.slice(pre, b.length - suf);
  const ops = a.slice(0, pre).map((t) => ({ op: "eq", t }));
  const n = A.length, m = B.length;
  if ((n + 1) * (m + 1) > 6e6) {
    B.forEach((t) => ops.push({ op: "eq", t }));
  } else {
    const W = m + 1, dp = new Int32Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i * W + j] = A[i] === B[j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { ops.push({ op: "eq", t: B[j] }); i++; j++; }
      else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) ops.push({ op: "del", t: A[i++] });
      else ops.push({ op: "ins", t: B[j++] });
    }
    while (i < n) ops.push({ op: "del", t: A[i++] });
    while (j < m) ops.push({ op: "ins", t: B[j++] });
  }
  b.slice(b.length - suf).forEach((t) => ops.push({ op: "eq", t }));
  return ops;
}

/* ===================== Rendering ===================== */

function render() {
  closePopover();
  const out = el.output;
  out.innerHTML = "";
  out.classList.remove("stale");
  out.classList.toggle("show-changes", el.showChanges.checked);

  const has = !!state.output;
  state.editedOut = false;
  try { out.contentEditable = has ? "plaintext-only" : "false"; } catch { out.contentEditable = has ? "true" : "false"; }
  el.outFoot.hidden = !has;
  updateOutputButtons();
  el.showChanges.disabled = !has;
  el.showChangesRow.classList.toggle("disabled", !has);

  if (!has) { el.changes.textContent = ""; updateEmpty(); return; }
  el.empty.hidden = true;

  const ops = diff(state.base, state.output);
  const frag = document.createDocumentFragment();
  let offset = 0, changes = 0, inChange = false;
  for (const { op, t } of ops) {
    if (op === "del") {
      if (!isSpace(t)) {
        frag.appendChild(Object.assign(document.createElement("span"), { className: "tok del", textContent: t }));
        if (!inChange) { changes++; inChange = true; }
      }
      continue;
    }
    const s = document.createElement("span");
    s.className = "tok" + (isWord(t) ? " word" : "") + (isSpace(t) ? " ws" : "") + (op === "ins" ? " ins" : "");
    s.textContent = t;
    s.dataset.start = offset;
    offset += t.length;
    frag.appendChild(s);
    if (op === "ins" && !isSpace(t)) { if (!inChange) { changes++; inChange = true; } }
    else if (!isSpace(t)) inChange = false;
  }
  out.appendChild(frag);
  el.changes.textContent = changes === 0 ? "No changes" : changes === 1 ? "1 change" : `${changes} changes`;
}

function updateOutputButtons() {
  el.accept.disabled = !state.output || state.output === el.input.value;
}

function updateEmpty() {
  const configured = isConfigured();
  el.empty.hidden = configured;
  if (!configured) el.emptyText.textContent = "Connect your own AI model to start getting ideas for improvement.";
}

function showError(msg, status) {
  state.output = "";
  render();
  el.output.contentEditable = "false";
  el.empty.hidden = true;
  const box = document.createElement("div");
  box.className = "error-box";
  box.textContent = msg;
  if (status === 401 || status === 403 || /key|model/i.test(msg)) {
    const b = Object.assign(document.createElement("button"), { className: "btn", textContent: "Open AI settings", type: "button" });
    b.onclick = openSettings;
    box.appendChild(document.createElement("br"));
    box.appendChild(b);
  }
  el.output.appendChild(box);
}

function updateInputUI() {
  const n = el.input.value.length;
  el.counter.textContent = n ? `${n.toLocaleString("en-US")} / ${MAX_CHARS.toLocaleString("en-US")}` : "";
  el.counter.classList.toggle("over", n >= MAX_CHARS);
  el.clear.hidden = n === 0;
  el.placeholder.hidden = n > 0;
  el.speakIn.hidden = n === 0;
  el.undo.hidden = state.undo.length === 0;
}

function toast(msg) {
  el.toast.textContent = msg;
  el.toast.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (el.toast.hidden = true), 1800);
}

/* ===================== Improve ===================== */

function requestBody(text) {
  return {
    provider: provider(), text,
    language: state.language,
    style: state.corrOnly ? "" : state.style,
    corrections_only: state.corrOnly,
    terms: state.terms,
    rules: state.rules,
  };
}
const requestKey = (text) => JSON.stringify(requestBody(text));

function scheduleImprove() {
  clearTimeout(state.timer);
  if (state.output) el.output.classList.add("stale");
  state.timer = setTimeout(runImprove, DEBOUNCE_MS);
}

async function runImprove() {
  clearTimeout(state.timer);
  const text = el.input.value;
  if (!text.trim()) {
    state.controller?.abort();
    state.output = state.base = state.lastKey = "";
    el.loading.hidden = true;
    render();
    return;
  }
  if (!isConfigured()) { state.output = ""; render(); return; }

  const key = requestKey(text);
  if (key === state.lastKey) { el.output.classList.remove("stale"); return; }

  state.controller?.abort();
  const controller = (state.controller = new AbortController());
  const id = ++state.reqId;
  el.loading.hidden = false;
  try {
    const r = await api("/api/improve", requestBody(text), controller.signal);
    if (id !== state.reqId) return;
    state.lastKey = key;
    state.base = text;
    state.output = r.text || "";
    state.altCache.clear();
    render();
  } catch (e) {
    if (e.name === "AbortError" || id !== state.reqId) return;
    showError(e.message, e.status);
  } finally {
    if (id === state.reqId) el.loading.hidden = true;
  }
}

/* ===================== Alternatives popover ===================== */

function sentenceRange(text, pos) {
  let s = pos;
  while (s > 0 && !/[.!?\n]/.test(text[s - 1])) s--;
  while (s < pos && /\s/.test(text[s])) s++;
  let e = pos;
  while (e < text.length && !/[.!?\n]/.test(text[e])) e++;
  while (e < text.length && /[.!?…"'”’)\]]/.test(text[e])) e++;
  return [s, e];
}

function closePopover() {
  el.popover.hidden = true;
  state.activeTok?.classList.remove("active");
  state.activeTok = null;
  state.altReq++;
}

function positionPopover(tok) {
  const r = tok.getBoundingClientRect();
  const pop = el.popover;
  pop.hidden = false;
  const w = pop.offsetWidth;
  let left = r.left + window.scrollX;
  left = Math.min(left, window.scrollX + document.documentElement.clientWidth - w - 16);
  left = Math.max(left, window.scrollX + 16);
  pop.style.left = left + "px";
  pop.style.top = r.bottom + window.scrollY + 8 + "px";
}

const skeleton = (n) => Array.from({ length: n }, (_, i) => `<div class="pop-skel" style="width:${70 - i * 14}%"></div>`).join("");

async function openAlternatives(tok) {
  if (state.activeTok === tok) { closePopover(); return; }
  closePopover();
  state.activeTok = tok;
  tok.classList.add("active");

  const start = +tok.dataset.start;
  const word = tok.textContent;
  const [ss, se] = sentenceRange(state.output, start);
  const sentence = state.output.slice(ss, se);

  el.popWords.innerHTML = skeleton(3);
  el.popSentences.innerHTML = skeleton(2);
  positionPopover(tok);

  const cacheKey = [sentence, word, state.language, state.style].join("\u0000");
  const id = ++state.altReq;
  let data = state.altCache.get(cacheKey);
  if (!data) {
    try {
      data = await api("/api/alternatives", { provider: provider(), sentence, word, language: state.language, style: state.corrOnly ? "" : state.style });
      state.altCache.set(cacheKey, data);
    } catch (e) {
      if (id !== state.altReq) return;
      el.popWords.innerHTML = "";
      el.popSentences.innerHTML = "";
      el.popWords.appendChild(Object.assign(document.createElement("div"), { className: "pop-empty", textContent: e.message }));
      return;
    }
  }
  if (id !== state.altReq) return;

  fillList(el.popWords, data.words.filter((w) => w !== word), "word", (w) => replaceRange(start, start + word.length, w));
  fillList(el.popSentences, data.sentences.filter((s) => s !== sentence), "sentence", (s) => replaceRange(ss, se, s));
  positionPopover(tok);
}

function fillList(container, items, cls, onPick) {
  container.innerHTML = "";
  if (!items.length) {
    container.appendChild(Object.assign(document.createElement("div"), { className: "pop-empty", textContent: "No alternatives found." }));
    return;
  }
  for (const it of items) {
    const b = Object.assign(document.createElement("button"), { className: "pop-item " + cls, textContent: it, type: "button" });
    b.onclick = (e) => { e.stopPropagation(); onPick(it); };
    container.appendChild(b);
  }
}

function replaceRange(from, to, text) {
  state.output = state.output.slice(0, from) + text + state.output.slice(to);
  render();
}

/* ===================== Language panel ===================== */

function renderLangList() {
  const q = el.langSearch.value.trim().toLowerCase();
  el.langList.innerHTML = "";
  const items = LANGUAGES.filter(([, label]) => label.toLowerCase().includes(q));
  if (!items.length) {
    el.langList.appendChild(Object.assign(document.createElement("div"), { className: "lp-none", textContent: "No results" }));
    return;
  }
  for (const [value, label] of items) {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "lp-item" + (value === state.language ? " selected" : "") });
    b.setAttribute("role", "option");
    b.appendChild(Object.assign(document.createElement("span"), { textContent: label }));
    b.onclick = () => { setLanguage(value); closeLangPanel(); };
    el.langList.appendChild(b);
  }
}

function openLangPanel() {
  closePopover();
  el.langSearch.value = "";
  renderLangList();
  closeStyles();
  el.langPanel.hidden = false;
  el.langBtn.setAttribute("aria-expanded", "true");
  el.langSearch.focus();
}
function closeLangPanel() { el.langPanel.hidden = true; el.langBtn.setAttribute("aria-expanded", "false"); }

function moveLangFocus(dir) {
  const items = [...el.langList.querySelectorAll(".lp-item")];
  if (!items.length) return;
  let i = items.findIndex((x) => x.classList.contains("kbd"));
  items[i]?.classList.remove("kbd");
  i = i < 0 ? (dir > 0 ? 0 : items.length - 1) : (i + dir + items.length) % items.length;
  items[i].classList.add("kbd");
  items[i].scrollIntoView({ block: "nearest" });
}

function setLanguage(v) {
  state.language = v;
  store.set("language", v);
  el.langLabel.textContent = (LANGUAGES.find(([x]) => x === v) || LANGUAGES[0])[1];
  runImprove();
}

/* ===================== Sidebar: styles ===================== */

function updateSidebar() {
  el.corrOnly.checked = state.corrOnly;
  const styleActive = !!state.style && !state.corrOnly;
  el.styleVal.textContent = state.corrOnly ? "Off" : state.style || "None set";
  el.stylesBtn.classList.toggle("has-value", styleActive);
  el.stylesBtn.classList.toggle("disabled", state.corrOnly);
  el.stylesBtn.disabled = false;
  el.stylesBtn.title = state.corrOnly ? "Turn off “Corrections only” to use styles" : "";
  el.rulesBadge.hidden = !state.rules.trim();
  el.termsBadge.hidden = !state.terms.length;
  el.termsBadge.textContent = state.terms.length;
}

function renderStylesModal() {
  const tab = state.styleTab;
  document.querySelectorAll(".seg-card").forEach((c) => c.classList.toggle("active", c.dataset.kind === tab));
  el.segStyle.textContent = state.style && kindOf(state.style) === "style" ? state.style : "None";
  el.segTone.textContent = state.style && kindOf(state.style) === "tone" ? state.style : "None";
  el.stylesSub.textContent = STYLE_SETS[tab].sub;
  el.stylesList.innerHTML = "";
  const current = state.style && kindOf(state.style) === tab ? state.style : "";
  for (const [name, desc] of [["", ""], ...STYLE_SETS[tab].items]) {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "opt" + (name === current ? " selected" : "") });
    const span = document.createElement("span");
    span.textContent = name || "None";
    if (desc) span.appendChild(Object.assign(document.createElement("small"), { textContent: desc }));
    b.appendChild(span);
    b.setAttribute("role", "option");
    b.onclick = () => { setStyle(name); closeStyles(); };
    el.stylesList.appendChild(b);
  }
}

function openStyles() {
  closeLangPanel();
  closePopover();
  state.styleTab = state.style ? kindOf(state.style) : "style";
  renderStylesModal();
  el.stylesPop.hidden = false;
  el.stylesBtn.setAttribute("aria-expanded", "true");
}
function closeStyles() { el.stylesPop.hidden = true; el.stylesBtn.setAttribute("aria-expanded", "false"); }

function setStyle(v) {
  state.style = v;
  store.set("style", v);
  updateSidebar();
  renderStylesModal();
  runImprove();
}

/* ===================== Sidebar: terms & rules ===================== */

function renderTerms() {
  el.termList.innerHTML = "";
  el.termEmpty.hidden = state.terms.length > 0;
  state.terms.forEach((t, i) => {
    const chip = Object.assign(document.createElement("span"), { className: "term-chip" });
    chip.appendChild(document.createTextNode(t));
    const x = Object.assign(document.createElement("button"), { type: "button", title: "Remove" });
    x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    x.onclick = () => { state.terms.splice(i, 1); saveTerms(); };
    chip.appendChild(x);
    el.termList.appendChild(chip);
  });
}
function saveTerms() { store.set("terms", state.terms); renderTerms(); updateSidebar(); }

/* ===================== AI settings ===================== */

function fillSettingsForm(kind) {
  const meta = PROVIDERS[kind];
  const s = state.settings;
  el.sProvider.value = kind;
  el.sKey.value = (s.keys && s.keys[kind]) || "";
  el.sModel.value = (s.models && s.models[kind]) || meta.model;
  el.sModel.placeholder = meta.models[0] ? `e.g. ${meta.models[0]}` : "Model ID";
  el.sModelList.innerHTML = meta.models.map((m) => `<option value="${m}">`).join("");
  el.sBase.value = s.base_url || "";
  el.sBaseWrap.hidden = !meta.custom;
  el.sKeyWrap.hidden = !!meta.noKey;
  el.sHelp.textContent = meta.help;
}

function openSettings() {
  closePopover();
  closeLangPanel();
  el.sProvider.innerHTML = Object.entries(PROVIDERS).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join("");
  fillSettingsForm(provider().kind);
  el.sKey.type = "password";
  el.sKeyToggle.textContent = "Show";
  el.settings.showModal();
}

function saveSettings() {
  const kind = el.sProvider.value;
  const s = state.settings;
  s.kind = kind;
  s.keys = s.keys || {};
  s.models = s.models || {};
  s.keys[kind] = el.sKey.value.trim();
  s.models[kind] = el.sModel.value.trim();
  if (PROVIDERS[kind].custom) s.base_url = el.sBase.value.trim();
  store.set("settings", s);
  updateAiButton();
  state.lastKey = "";
  render();
  runImprove();
  toast("AI settings saved");
}

function updateAiButton() {
  const p = provider();
  const ok = isConfigured();
  el.aiBtn.classList.toggle("connected", ok);
  el.aiLabel.textContent = ok ? `${PROVIDERS[p.kind].short} · ${p.model}` : "Connect AI model";
}

/* ===================== Actions ===================== */

async function copyOutput() {
  try { await navigator.clipboard.writeText(state.output); }
  catch {
    const ta = Object.assign(document.createElement("textarea"), { value: state.output });
    document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
  }
  toast("Copied to clipboard");
}

function speak(text, btn) {
  if (!("speechSynthesis" in window)) { toast("Speech is not supported here"); return; }
  const synth = window.speechSynthesis;
  const wasOn = btn.classList.contains("on");
  synth.cancel();
  el.speakIn.classList.remove("on");
  el.speakOut.classList.remove("on");
  if (wasOn || !text.trim()) return;
  const u = new SpeechSynthesisUtterance(text);
  if (state.language) {
    const map = { "English (American)": "en-US", "English (British)": "en-GB", German: "de-DE", French: "fr-FR", Spanish: "es-ES", Italian: "it-IT", "Portuguese (Brazilian)": "pt-BR", "Portuguese (European)": "pt-PT", Dutch: "nl-NL", Polish: "pl-PL", Japanese: "ja-JP", Korean: "ko-KR", "Chinese (simplified)": "zh-CN" };
    if (map[state.language]) u.lang = map[state.language];
  }
  u.onend = u.onerror = () => btn.classList.remove("on");
  btn.classList.add("on");
  synth.speak(u);
}

function setInput(text) {
  el.input.value = text;
  store.set("text", text);
  updateInputUI();
}

function acceptAll() {
  if (!state.output) return;
  state.undo.push(el.input.value);
  setInput(state.output);
  state.base = state.output;
  state.lastKey = requestKey(state.output);
  render();
}

function undo() {
  if (!state.undo.length) return;
  setInput(state.undo.pop());
  runImprove();
}

/* ===================== Wiring ===================== */

el.input.addEventListener("input", () => {
  updateInputUI();
  store.set("text", el.input.value);
  closePopover();
  if (!el.input.value.trim()) runImprove(); else scheduleImprove();
});
el.input.addEventListener("paste", () => setTimeout(runImprove, 0));
el.input.addEventListener("focus", () => el.inputCard.classList.add("focused"));
el.input.addEventListener("blur", () => el.inputCard.classList.remove("focused"));

el.clear.onclick = () => {
  if (el.input.value) state.undo.push(el.input.value);
  setInput("");
  runImprove();
  el.input.focus();
};
el.undo.onclick = undo;
el.accept.onclick = acceptAll;
el.copy.onclick = copyOutput;
el.speakIn.onclick = () => speak(el.input.value, el.speakIn);
el.speakOut.onclick = () => speak(state.output, el.speakOut);
el.setupBtn.onclick = openSettings;
el.aiBtn.onclick = openSettings;

el.output.addEventListener("click", (e) => {
  if (!state.output) return;
  // After manual edits, re-sync the highlighted tokens before looking up the clicked word.
  if (state.editedOut) render();
  const hit = document.elementFromPoint(e.clientX, e.clientY);
  const tok = hit && hit.closest && hit.closest("#output .tok.word");
  closeLangPanel();
  closeStyles();
  if (!tok || tok.classList.contains("del")) { closePopover(); return; }
  e.stopPropagation();
  openAlternatives(tok);
});
// Editing the improved text directly (like DeepL)
el.output.addEventListener("input", () => {
  state.output = el.output.innerText.replace(/\n$/, "");
  state.editedOut = true;
  closePopover();
  updateOutputButtons();
});
el.output.addEventListener("blur", () => { if (state.editedOut) render(); });
el.popover.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus/selection
el.popover.addEventListener("click", (e) => e.stopPropagation());

// Language
el.langBtn.onclick = (e) => { e.stopPropagation(); el.langPanel.hidden ? openLangPanel() : closeLangPanel(); };
el.langPanel.addEventListener("click", (e) => e.stopPropagation());
el.langSearch.addEventListener("input", renderLangList);
el.langSearch.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); moveLangFocus(1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); moveLangFocus(-1); }
  else if (e.key === "Enter") (el.langList.querySelector(".lp-item.kbd") || el.langList.querySelector(".lp-item"))?.click();
});

// Sidebar
el.collapse.onclick = () => {
  const c = el.workspace.classList.toggle("collapsed");
  el.collapse.title = c ? "Expand panel" : "Collapse panel";
  store.set("collapsed", c);
};
el.corrOnly.onchange = () => { closeStyles(); state.corrOnly = el.corrOnly.checked; store.set("corrOnly", state.corrOnly); updateSidebar(); runImprove(); };
el.showChanges.onchange = () => { store.set("showChanges", el.showChanges.checked); el.output.classList.toggle("show-changes", el.showChanges.checked); };
el.stylesBtn.onclick = (e) => {
  e.stopPropagation();
  if (state.corrOnly) { toast("Turn off “Corrections only” to use styles"); return; }
  el.stylesPop.hidden ? openStyles() : closeStyles();
};
el.stylesPop.addEventListener("click", (e) => e.stopPropagation());
document.querySelectorAll(".seg-card").forEach((c) => (c.onclick = () => { state.styleTab = c.dataset.kind; renderStylesModal(); }));
el.stylesReset.onclick = () => { setStyle(""); closeStyles(); };

el.termsBtn.onclick = () => { renderTerms(); el.termInput.value = ""; el.termAdd.disabled = true; el.termsModal.showModal(); el.termInput.focus(); };
el.termInput.addEventListener("input", () => (el.termAdd.disabled = !el.termInput.value.trim()));
el.termForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const t = el.termInput.value.trim();
  if (t && !state.terms.includes(t)) { state.terms.push(t); saveTerms(); }
  el.termInput.value = "";
  el.termAdd.disabled = true;
});
el.termsModal.addEventListener("close", () => runImprove());

el.rulesBtn.onclick = () => { el.rulesInput.value = state.rules; el.rulesModal.showModal(); el.rulesInput.focus(); };
el.rulesSave.onclick = () => { state.rules = el.rulesInput.value; store.set("rules", state.rules); updateSidebar(); el.rulesModal.close(); runImprove(); };
el.rulesClear.onclick = () => { el.rulesInput.value = ""; };

// Settings
el.sProvider.onchange = () => fillSettingsForm(el.sProvider.value);
el.sKeyToggle.onclick = () => {
  const show = el.sKey.type === "password";
  el.sKey.type = show ? "text" : "password";
  el.sKeyToggle.textContent = show ? "Hide" : "Show";
};
el.settingsForm.addEventListener("submit", saveSettings);

// Dialogs: close buttons and click on backdrop
document.querySelectorAll("dialog").forEach((d) => {
  d.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => d.close()));
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
});

document.addEventListener("click", () => { closeLangPanel(); closePopover(); closeStyles(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeLangPanel(); closePopover(); closeStyles(); } });
window.addEventListener("resize", closePopover);

/* ===================== Init ===================== */

el.input.value = store.get("text", "");
el.showChanges.checked = store.get("showChanges", false);
if (store.get("collapsed", false)) el.workspace.classList.add("collapsed");
el.langLabel.textContent = (LANGUAGES.find(([x]) => x === state.language) || LANGUAGES[0])[1];
updateInputUI();
updateSidebar();
updateAiButton();
render();
if (!isConfigured()) openSettings();
else if (el.input.value.trim()) runImprove();
el.input.focus();
