# SurfaceL Write

A lightweight AI writing assistant: type or paste text on the left, and get an improved version on the right with the changes highlighted. It uses **your own AI API key** (Anthropic Claude, OpenAI, OpenRouter, OpenCode Zen, Ollama, or any OpenAI-compatible endpoint).

One small Rust binary (~2 MB) serves the UI and talks to the AI provider. The same code runs as a **web server** or a **native desktop app**.

## Features

Layout modelled on the DeepL Write page: language bar, input and output cards, and an "Editing tools" sidebar.

- Live improvement while you type (debounced)
- Language picker with search (Detect language keeps the input language; picking another translates into it)
- **Corrections only**: fix spelling, grammar and punctuation without rephrasing
- **Styles** dialog with Style (Simple, Business, Academic, Casual) or Tone (Enthusiastic, Friendly, Confident, Diplomatic), plus Reset
- Changed words in green; **Show changes** also shows deleted text struck through
- Click any word in the result for alternative words and rephrasings of the sentence
- **Style rules** (your own instructions) and **Terms** (words/phrases that are never edited)
- Listen (text-to-speech), undo, clear, copy, "use improved text", 10,000-character counter, collapsible sidebar
- All settings (provider, key, model, terms, rules) are stored only in the browser's localStorage

## Run

```bash
# Web server on http://127.0.0.1:3000
cargo run --release

# Desktop app (native window, uses the system WebView)
cargo run --release --features desktop
```

Environment variables (web mode):

| Var | Default | Meaning |
|---|---|---|
| `HOST` | `127.0.0.1` | Bind address (`0.0.0.0` to expose) |
| `PORT` | `3000` | Port |
| `ALLOW_CUSTOM_ENDPOINTS` | `true` | Set `false` on a public server so users can't make it call arbitrary URLs (disables the Ollama and Custom providers) |

## Deploy on the web

```bash
docker build -t surfacel .
docker run -p 8080:8080 surfacel
```

Works on any container host (Fly.io, Railway, Render, a VPS…). Put it behind HTTPS, because API keys pass through the server on each request. The server never stores them.

## Structure

```
src/main.rs   routes + desktop window (feature "desktop")
src/llm.rs    prompts + Anthropic / OpenAI-compatible calls
web/          index.html, style.css, app.js (embedded into the binary at compile time)
```

## Notes on providers

- **Anthropic**: create a key in the Claude Console. Claude Code / Claude Pro subscriptions do not give API keys.
- **OpenCode Zen / OpenRouter / OpenAI**: paste the key and a model ID from that provider.
- **Ollama**: no key needed; works in the desktop app or when the server runs on your own machine.
