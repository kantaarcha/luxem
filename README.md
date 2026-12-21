# Luxem A1 — Personal Study Companion (PATCH 1.0.2)

A personal study workspace for *Schwätzt Dir Lëtzebuergesch? – Niveau A1*, built in an **Office / Google Workspace & Gmail-inspired layout** with **`Playfair Display`** (headings) and **`Jost`** by Owen Earl (body & UI).

## What’s New in PATCH 1.0.2

- **Clean wordmark header:** Removed the inline header logo image so the `Luxem` wordmark stands cleanly on its own (browser tab favicon kept).
- **`Jost` typography:** Switched all body/UI content to **Jost** (by Owen Earl) for crisp readability.
- **Dictionary-style AI speaker button:** Added a speaker icon on vocabulary words, commands, and example sentences using Luxembourgish TTS (`tl=lb` via Google Translate / Web Speech API when available) with a safe fallback link and **LOD.lu** official dictionary links.
- **`?` Abbreviation tooltips (`AbbrHint`):** Hover or click small `?` hints on `M / F / N / PL`, `IPA`, `K1–K6`, `WK1–WK2`, and `V2` to see instant explanations.
- **Interactive Tutorial Modal:** A 5-step onboarding guide auto-opens on first visit and can be reopened anytime from the top **Guide** button.
- **Extra study conveniences:** One-click Luxembourgish accent buttons (`ë`, `é`, `ä`, `’`) in Add Word, Notes, and Scratchpad; copy buttons on words; **Shuffle** and **Again only** filters in Flashcards.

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
