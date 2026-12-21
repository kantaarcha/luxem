# Luxem A1 — Personal Study Companion (PATCH 1.0.3)

A personal study workspace for *Schwätzt Dir Lëtzebuergesch? – Niveau A1*, built in an **Office / Google Workspace & Gmail-inspired layout** with **`Playfair Display`** (headings) and **`Jost`** by Owen Earl (body & UI).

## What’s New in PATCH 1.0.3

- **Closest-accent TTS fallback (German `de`):** Since Google Translate lacks a dedicated Luxembourgish (`lb`) voice, the speaker button now uses **German (`de-DE` / `de`)** — the closest West Central Germanic accent — via Web Speech API first, then Google Translate `tl=de` fallback, paired with **LOD.lu** links for native human recordings.
- **Non-clipping `?` tooltips (React Portal):** `AbbrHint` tooltips now render via `createPortal` into `document.body` with viewport boundary clamping, so explanations never get clipped inside cards, tables, or scrollable panels.
- **Anti-slop UI polish & dropdown spacing:** Replaced nested rounded card boxes across Overview, Chapter Companion, Instruction Drawer, Reference Views, and Orthografie 2020 with clean editorial hairline dividers; improved padding and clearance on search and `<select>` dropdowns.

## Previous Highlights (PATCH 1.0.2)

- Clean `Luxem` wordmark header, `Jost` body font, 5-step interactive Tutorial (**Guide** button), one-click accent buttons (`ë`, `é`, `ä`, `’`), and Flashcards **Shuffle** / **Again only** filters.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

> **Copyright & Local PDF note:** This app does not download or host INLL textbook PDFs or audio files (excluded via `.gitignore`). Load your own local copies directly inside the browser, or click the `sdl.inll.lu` links for official chapter audio and answer keys.
