# Luxem A1 — Personal Study Companion (PATCH 1.0.1)

A personal study workspace for *Schwätzt Dir Lëtzebuergesch? – Niveau A1*, built in an **Office / Google Workspace & Gmail-inspired layout** with **`Playfair Display`** + **`Source Sans 3`**.

## What’s New in PATCH 1.0.1

- **English-first UI & study content:** All chapter summaries, vocabulary meanings, IPA pronunciation hints, grammar notes, `Orthografie 2020`, and the textbook Instruction Decoder are now in English.
- **Custom transparent logo & icons:** Added transparent `public/logo.png`, `public/favicon.png`, and `public/apple-touch-icon.png` wired across the app header and browser tab.
- **Multi-file audio playlist:** Select multiple MP3/WAV/M4A files at once (naturally sorted so `Audio 2` precedes `Audio 10`), with Previous/Next track controls, track dropdown, playback speed (`0.75x–1.25x`), `±5s`, A-B Loop, and error handling.
- **Hardened local PDF viewer:** Proper `pdfjs-dist` document/render cleanup, `.pdf` filename extension fallback on drag-and-drop, **Fit width** button, and clearer password/corruption errors.
- **Fixed split-pane resizer:** Dragging the divider between the PDF pane and companion panel now smoothly resizes both panes proportionally.
- **Code splitting:** `ChapterWorkspace` is lazy-loaded so `pdfjs-dist` no longer inflates the initial bundle.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

> **Copyright note:** This repository does not store INLL textbook PDFs or audio files (excluded via `.gitignore`). Load your own local copies directly in the browser or open [sdl.inll.lu](https://sdl.inll.lu/).
