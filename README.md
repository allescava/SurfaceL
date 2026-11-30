# Inkwell Write

A lightweight AI writing assistant: type or paste text on the left, and get an improved version on the right with the changes highlighted. It uses **your own AI API key** (Anthropic Claude, OpenAI, OpenRouter, OpenCode Zen, Ollama, or any OpenAI-compatible endpoint).

One small Rust binary (~2 MB) serves the UI and talks to the AI provider. The same code runs as a **web server** or a **native desktop app**.

## Features

- Live improvement while you type (debounced)
- Target language (or keep the input language; other languages get translated)
- Styles (Simple, Business, Academic, Casual) and tones (Enthusiastic, Friendly, Confident, Diplomatic)
- "Show changes" toggle (insertions highlighted, deletions struck through) and a change count
- Click any word in the result to get alternative words **and** rephrasings of the whole sentence
- Accept all (copy the result into your text), undo, copy to clipboard, clear, 10,000-character counter
- Settings (provider / key / model) are stored only in the browser's localStorage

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
docker build -t inkwell .
docker run -p 8080:8080 inkwell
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
