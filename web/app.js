"use strict";

/* ===================== Config ===================== */

const MAX_CHARS = 10000;
const DEBOUNCE_MS = 800;

const LANGUAGES = [
  ["", "Detect language", "Keep the input language"],
  ["English (American)", "English (American)"],
  ["English (British)", "English (British)"],
  ["German", "German"],
  ["French", "French"],
  ["Spanish", "Spanish"],
  ["Italian", "Italian"],
  ["Portuguese (Brazilian)", "Portuguese (Brazilian)"],
  ["Portuguese (European)", "Portuguese (European)"],
  ["Dutch", "Dutch"],
  ["Polish", "Polish"],
  ["Japanese", "Japanese"],
  ["Korean", "Korean"],
  ["Chinese (simplified)", "Chinese (simplified)"],
];

const STYLES = [
  { group: "Styles", items: [
    ["Simple", "Clear and easy to understand"],
    ["Business", "Professional and precise"],
    ["Academic", "Formal and scholarly"],
    ["Casual", "Relaxed and conversational"],
  ]},
  { group: "Tones", items: [
    ["Enthusiastic", "Energetic and positive"],
    ["Friendly", "Warm and approachable"],
    ["Confident", "Assured and direct"],
    ["Diplomatic", "Tactful and considerate"],
  ]},
];

const PROVIDERS = {
  anthropic: {
    label: "Anthropic (Claude)",
    model: "claude-opus-5-5",
    models: ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-fable-5-2"],
    help: "Create an API key in the Claude Console (platform.claude.com). Claude Pro/Max subscriptions used by Claude Code are separate and don't provide API keys.",
  },
  openai: {
    label: "OpenAI",
    model: "",
    models: [],
    help: "Create a key at platform.openai.com/api-keys and enter any chat model ID.",
  },
  openrouter: {
    label: "OpenRouter (any model)",
    model: "",
    models: ["anthropic/claude-opus-5-5", "anthropic/claude-sonnet-5-5"],
    help: "One key for hundreds of models. Create it at openrouter.ai/keys. Use IDs like anthropic/claude-sonnet-5-5.",
  },
  opencode: {
    label: "OpenCode Zen",
    model: "",
    models: [],
    help: "Use your OpenCode Zen API key and a model ID from your Zen dashboard.",
  },
  ollama: {
    label: "Ollama (local, no key)",
    model: "",
    models: [],
    noKey: true,
    help: "Runs models on your machine via http://localhost:11434. Works in the desktop app or when you run the server locally.",
  },
  custom: {
    label: "Custom (OpenAI-compatible)",
    model: "",
    models: [],
    custom: true,
    help: "Any endpoint that implements /chat/completions (LM Studio, vLLM, Groq, Together, Mistral…).",
  },
};

/* ===================== Storage (best effort) ===================== */

const store = {
  get(k, d) { try { const v = localStorage.getItem("inkwell." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("inkwell." + k, JSON.stringify(v)); } catch {} },
};

/* ===================== State ===================== */

const $ = (s) => document.querySelector(s);
const el = {
  input: $("#input"), output: $("#output"), empty: $("#empty"), emptyText: $("#emptyText"),
  setupBtn: $("#setupBtn"), loading: $("#loading"), counter: $("#counter"), clear: $("#clearBtn"),
  undo: $("#undoBtn"), accept: $("#acceptBtn"), copy: $("#copyBtn"), changes: $("#changes"),
  showChanges: $("#showChanges"), langDD: $("#langDropdown"), langBtn: $("#langBtn"), langMenu: $("#langMenu"),
  langLabel: $("#langLabel"), styleDD: $("#styleDropdown"), styleBtn: $("#styleBtn"), styleMenu: $("#styleMenu"),
  styleLabel: $("#styleLabel"), popover: $("#popover"), popWords: $("#popWords"), popSentences: $("#popSentences"),
  settings: $("#settings"), sProvider: $("#sProvider"), sKey: $("#sKey"), sKeyWrap: $("#sKeyWrap"),
  sKeyToggle: $("#sKeyToggle"), sModel: $("#sModel"), sModelList: $("#sModelList"), sBase: $("#sBase"),
  sBaseWrap: $("#sBaseWrap"), sHelp: $("#sHelp"), sCancel: $("#sCancel"), settingsForm: $("#settingsForm"),
  modelBadge: $("#modelBadge"), toast: $("#toast"),
};

const state = {
  settings: store.get("settings", { kind: "anthropic", keys: {}, models: {}, base_url: "" }),
  language: store.get("language", ""),
  style: store.get("style", ""),
  output: "",       // current improved text (may include picked alternatives)
  base: "",         // input text the output was produced from (diff baseline)
  lastKey: "",
  reqId: 0,
  controller: null,
  timer: 0,
  undo: [],
  altCache: new Map(),
  altReq: 0,
  activeTok: null,
};

function provider() {
  const s = state.settings;
  const p = PROVIDERS[s.kind] || PROVIDERS.anthropic;
  return {
    kind: s.kind,
    api_key: (s.keys && s.keys[s.kind]) || "",
    model: (s.models && s.models[s.kind]) || p.model,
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
  const r = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const j = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) {
    const e = new Error(j.error || `HTTP ${r.status}`);
    e.status = r.status;
    throw e;
  }
  return j;
}

/* ===================== Diff (word level LCS) ===================== */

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
    // Too big to diff cheaply: show the text without highlights.
    B.forEach((t) => ops.push({ op: "eq", t }));
  } else {
    const W = m + 1;
    const dp = new Int32Array((n + 1) * W);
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
  el.empty.hidden = has;
  el.copy.disabled = !has;
  el.accept.disabled = !has || state.output === el.input.value;

  if (!has) { el.changes.textContent = ""; updateEmpty(); return; }

  const ops = diff(state.base, state.output);
  const frag = document.createDocumentFragment();
  let offset = 0, changes = 0, inChange = false;
  for (const { op, t } of ops) {
    if (op === "del") {
      if (!isSpace(t)) {
        const s = document.createElement("span");
        s.className = "tok del";
        s.textContent = t;
        frag.appendChild(s);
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

function updateEmpty() {
  if (!isConfigured()) {
    el.emptyText.textContent = "Connect your AI model to start improving your writing.";
    el.setupBtn.hidden = false;
  } else {
    el.emptyText.textContent = "Improved text will appear here.";
    el.setupBtn.hidden = true;
  }
}

function showError(msg, status) {
  state.output = "";
  el.output.innerHTML = "";
  el.empty.hidden = true;
  el.copy.disabled = el.accept.disabled = true;
  el.changes.textContent = "";
  const box = document.createElement("div");
  box.className = "error-box";
  box.textContent = msg;
  if (status === 401 || status === 403 || /key|model/i.test(msg)) {
    const b = document.createElement("button");
    b.className = "btn ghost small";
    b.textContent = "Open settings";
    b.onclick = openSettings;
    box.appendChild(document.createElement("br"));
    box.appendChild(b);
  }
  el.output.appendChild(box);
}

function setLoading(on) { el.loading.hidden = !on; }

function updateCounter() {
  const n = el.input.value.length;
  el.counter.textContent = `${n.toLocaleString("en-US")} / ${MAX_CHARS.toLocaleString("en-US")}`;
  el.counter.classList.toggle("over", n >= MAX_CHARS);
  el.clear.hidden = n === 0;
}

function toast(msg) {
  el.toast.textContent = msg;
  el.toast.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (el.toast.hidden = true), 1800);
}

/* ===================== Improve ===================== */

function requestKey(text) {
  const p = provider();
  return JSON.stringify([text, state.language, state.style, p.kind, p.model, p.base_url]);
}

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
    setLoading(false);
    render();
    return;
  }
  if (!isConfigured()) { state.output = ""; render(); return; }

  const key = requestKey(text);
  if (key === state.lastKey) { el.output.classList.remove("stale"); return; }

  state.controller?.abort();
  const controller = (state.controller = new AbortController());
  const id = ++state.reqId;
  setLoading(true);
  try {
    const r = await api("/api/improve", {
      provider: provider(), text, language: state.language, style: state.style,
    }, controller.signal);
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
    if (id === state.reqId) setLoading(false);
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

function skeleton(n) {
  return Array.from({ length: n }, (_, i) => `<div class="pop-skel" style="width:${70 - i * 12}%"></div>`).join("");
}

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

  const cacheKey = `${sentence}\u0000${word}\u0000${state.language}\u0000${state.style}`;
  const id = ++state.altReq;
  let data = state.altCache.get(cacheKey);
  if (!data) {
    try {
      data = await api("/api/alternatives", {
        provider: provider(), sentence, word, language: state.language, style: state.style,
      });
      state.altCache.set(cacheKey, data);
    } catch (e) {
      if (id !== state.altReq) return;
      el.popWords.innerHTML = "";
      el.popSentences.innerHTML = "";
      const d = document.createElement("div");
      d.className = "pop-empty";
      d.textContent = e.message;
      el.popWords.appendChild(d);
      return;
    }
  }
  if (id !== state.altReq) return;

  fillList(el.popWords, data.words.filter((w) => w !== word), "word", (w) => {
    replaceRange(start, start + word.length, w);
  });
  fillList(el.popSentences, data.sentences.filter((s) => s !== sentence), "sentence", (s) => {
    replaceRange(ss, se, s);
  });
  positionPopover(tok);
}

function fillList(container, items, cls, onPick) {
  container.innerHTML = "";
  if (!items.length) {
    const d = document.createElement("div");
    d.className = "pop-empty";
    d.textContent = "No alternatives found.";
    container.appendChild(d);
    return;
  }
  for (const it of items) {
    const b = document.createElement("button");
    b.className = "pop-item " + cls;
    b.textContent = it;
    b.onclick = (e) => { e.stopPropagation(); onPick(it); };
    container.appendChild(b);
  }
}

function replaceRange(from, to, text) {
  state.output = state.output.slice(0, from) + text + state.output.slice(to);
  render();
}

/* ===================== Dropdowns ===================== */

function buildLangMenu() {
  el.langMenu.innerHTML = "";
  LANGUAGES.forEach(([value, label, sub], i) => {
    const b = document.createElement("button");
    b.className = "dd-item" + (value === state.language ? " selected" : "");
    b.innerHTML = sub ? `<span>${label}<br><small>${sub}</small></span>` : `<span>${label}</span>`;
    b.onclick = () => { setLanguage(value); closeDropdowns(); };
    el.langMenu.appendChild(b);
    if (i === 0) el.langMenu.appendChild(Object.assign(document.createElement("div"), { className: "dd-sep" }));
  });
  const cur = LANGUAGES.find(([v]) => v === state.language) || LANGUAGES[0];
  el.langLabel.textContent = cur[1];
}

function buildStyleMenu() {
  el.styleMenu.innerHTML = "";
  const def = document.createElement("button");
  def.className = "dd-item" + (state.style === "" ? " selected" : "");
  def.innerHTML = `<span>Default<br><small>No specific style or tone</small></span>`;
  def.onclick = () => { setStyle(""); closeDropdowns(); };
  el.styleMenu.appendChild(def);
  for (const g of STYLES) {
    el.styleMenu.appendChild(Object.assign(document.createElement("div"), { className: "dd-group", textContent: g.group }));
    for (const [name, desc] of g.items) {
      const b = document.createElement("button");
      b.className = "dd-item" + (state.style === name ? " selected" : "");
      b.innerHTML = `<span>${name}<br><small>${desc}</small></span>`;
      b.onclick = () => { setStyle(name); closeDropdowns(); };
      el.styleMenu.appendChild(b);
    }
  }
  el.styleLabel.textContent = state.style || "Styles & tones";
  el.styleBtn.classList.toggle("has-value", !!state.style);
}

function setLanguage(v) { state.language = v; store.set("language", v); buildLangMenu(); runImprove(); }
function setStyle(v) { state.style = v; store.set("style", v); buildStyleMenu(); runImprove(); }

function closeDropdowns() { document.querySelectorAll(".dropdown.open").forEach((d) => d.classList.remove("open")); }
function toggleDropdown(dd) {
  const open = dd.classList.contains("open");
  closeDropdowns();
  closePopover();
  if (!open) dd.classList.add("open");
}

/* ===================== Settings ===================== */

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
  closeDropdowns();
  el.sProvider.innerHTML = Object.entries(PROVIDERS).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join("");
  fillSettingsForm(state.settings.kind);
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
  updateBadge();
  state.lastKey = "";
  render();
  runImprove();
  toast("Settings saved");
}

function updateBadge() {
  const p = provider();
  if (isConfigured()) {
    el.modelBadge.hidden = false;
    el.modelBadge.textContent = `${PROVIDERS[p.kind].label.replace(/ \(.*\)$/, "")} · ${p.model}`;
  } else {
    el.modelBadge.hidden = true;
  }
}

/* ===================== Actions ===================== */

async function copyOutput() {
  const text = state.output;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast("Copied to clipboard");
}

function acceptAll() {
  if (!state.output) return;
  state.undo.push(el.input.value);
  el.undo.disabled = false;
  el.input.value = state.output;
  state.base = state.output;
  state.lastKey = requestKey(state.output);
  store.set("text", el.input.value);
  updateCounter();
  render();
}

function undo() {
  if (!state.undo.length) return;
  el.input.value = state.undo.pop();
  el.undo.disabled = state.undo.length === 0;
  store.set("text", el.input.value);
  updateCounter();
  runImprove();
}

/* ===================== Wiring ===================== */

el.input.addEventListener("input", () => {
  updateCounter();
  store.set("text", el.input.value);
  closePopover();
  if (!el.input.value.trim()) runImprove();
  else scheduleImprove();
});
el.input.addEventListener("paste", () => setTimeout(runImprove, 0));

el.clear.onclick = () => {
  if (el.input.value) { state.undo.push(el.input.value); el.undo.disabled = false; }
  el.input.value = "";
  store.set("text", "");
  updateCounter();
  runImprove();
  el.input.focus();
};
el.undo.onclick = undo;
el.accept.onclick = acceptAll;
el.copy.onclick = copyOutput;
el.showChanges.onchange = () => { store.set("showChanges", el.showChanges.checked); el.output.classList.toggle("show-changes", el.showChanges.checked); };

el.output.addEventListener("click", (e) => {
  const tok = e.target.closest(".tok.word");
  if (!tok || tok.classList.contains("del")) return;
  e.stopPropagation();
  closeDropdowns();
  openAlternatives(tok);
});

el.langBtn.onclick = (e) => { e.stopPropagation(); toggleDropdown(el.langDD); };
el.styleBtn.onclick = (e) => { e.stopPropagation(); toggleDropdown(el.styleDD); };
el.langMenu.onclick = el.styleMenu.onclick = el.popover.onclick = (e) => e.stopPropagation();

document.addEventListener("click", () => { closeDropdowns(); closePopover(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeDropdowns(); closePopover(); }
});
window.addEventListener("resize", closePopover);

$("#openSettings").onclick = openSettings;
el.setupBtn.onclick = openSettings;
el.sProvider.onchange = () => fillSettingsForm(el.sProvider.value);
el.sKeyToggle.onclick = () => {
  const show = el.sKey.type === "password";
  el.sKey.type = show ? "text" : "password";
  el.sKeyToggle.textContent = show ? "Hide" : "Show";
};
el.sCancel.onclick = () => el.settings.close();
el.settingsForm.addEventListener("submit", () => saveSettings());

/* ===================== Init ===================== */

el.input.value = store.get("text", "");
el.showChanges.checked = store.get("showChanges", true);
buildLangMenu();
buildStyleMenu();
updateCounter();
updateBadge();
render();
if (!isConfigured()) openSettings();
else if (el.input.value.trim()) runImprove();
el.input.focus();
