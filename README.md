# Luxem A1 — Personal Study Companion (PATCH 1.0.7)

A personal study workspace for *Schwätzt Dir Lëtzebuergesch? – Niveau A1*, built in an **Office / Google Workspace & Gmail-inspired layout** with **`Playfair Display`** (headings) and **`Jost`** by Owen Earl (body & UI).

## What’s New in PATCH 1.0.7

- **New dark-mode-ready `Luxem.` wordmark logo & `L.` icons:** Generated a fresh serif wordmark (`#5BA3E6` sky-cobalt blue + `#E05A54` coral-red dot) with its black background removed cleanly so it pops on Dark Mode and stays sharp on Light & Sepia (`public/logo.png`, `public/favicon.png`, `public/apple-touch-icon.png`).
- **Tactile UI sound effects (Web Audio API):** Added subtle, instant zero-latency sounds (`src/utils/sfx.ts`) for clicking navigation/tabs, opening drawers, flipping flashcards (soft card swoosh), shuffling (triple riffle), rating cards (`Again` / `Good` / `Easy`), and completing chapters — with a **Sound On/Off** toggle in the top bar (saved in `localStorage`).

## Previous Highlights (PATCH 1.0.65)

- **Read EVERY word in multi-word phrases (no caps):** Removed the 3-word sentence cap and 4-term slash cap in `splitTermsForLod` and removed multi-word phrase collapses from `LOD_LEMMA_MAP`. Phrases like `Wéi geet et?`, `Wann ech gelift`, or 4–6+ word sentences now resolve and play **every sub-word sequentially** from `LOD.lu` (and show all missing `LOD:` links if any cannot play inline).
- **Attached `d’` article stripping:** Words like `d’Sonn` or `d’Gare` inside phrases now resolve cleanly to `Sonn` / `Gare` for `LOD.lu` lookups.

## Previous Highlights (PATCH 1.0.6)

- **Exact `LOD.lu` article URL format:** Switched all dictionary links from the broken `lod.lu/en/?q=...` path to `https://lod.lu/artikel/{LOD_ID}?lemma={encodeURIComponent(lemma)}` (e.g. `https://lod.lu/artikel/ENTSCHELLEGEN1?lemma=entsch%C3%ABllegen`).
- **Smart noun/verb/adjective lemma resolution:** Added `LOD_LEMMA_MAP` (mapping conjugated verbs, imperatives, and textbook commands like `Entschëllegt` → `entschëllegen`, `Lauschtert` → `lauschteren`, `Schreift` → `schreiwen`) plus automatic candidate retries for unknown words (verb `-t/-st` → `-en`, plural `-en/-er/-s` → singular).

## Previous Highlights (PATCH 1.0.5)

- **Default A4 Fit-Page PDF view:** PDFs now open automatically in **Fit full page (A4)** mode using a live `ResizeObserver`, so the entire page width and height are visible with zero cropping on load, resize, or divider drag.
- **Wider default PDF desk (`65% / 35%`):** Adjusted the default split ratio in `ChapterWorkspace` (giving the PDF more breathing room and shrinking the right companion panel slightly while remaining freely resizable).
- **Quick view toggles:** Added **Fit full page (`Scan`)** alongside **Fit width (`Maximize2`)** in the PDF toolbar; manual Zoom In/Out keeps your custom scale.

## Previous Highlights (PATCH 1.0.47)

- **Removed Web Speech API & Google Translate TTS completely:** Zero English voice fallback anywhere in the app. If a recording isn't available from `LOD.lu`, playback stays silent and shows direct links instead.
- **Multi-word & `/` sequential LOD.lu lookup:** Entries with `/` (e.g., `jo / neen`, `Bus / Tram / Zuch`) or 2–3 words are split and played sequentially from `LOD.lu` with live `1/3` progress indicators and per-word `LOD:` fallback links.

## Previous Highlights (PATCH 1.0.45)

- **Native Luxembourgish audio from `LOD.lu`:** Single-word speaker clicks now stream authentic human recordings directly from the official open dictionary (`https://lod.lu/uploads/AAC/<id>.m4a` / `.ogg`, resolving IDs via `lod.lu/api/en/search` when CORS permits and caching in memory).
- **Zero English fallback:** Falls back strictly to `lb`/`de` Web Speech API voices or Google Translate `tl=de`, and displays a subtle source tag (`Native LOD.lu` / `DE approx`) after playback.
- **`Sproochmaschinn.lu` AI TTS link:** Added a direct backup link to Luxembourg’s official government AI text-to-speech (`ZLS Sproochmaschinn.lu`) when inline playback is blocked.

## Previous Highlights (PATCH 1.0.4)

- **Strict German (`de-DE`) TTS fix:** Waits asynchronously for Web Speech API voices to load (`voiceschanged`), enforces `lang='de-DE'` so it never falls back to English, tries both `tw-ob` and `gtx` Google Translate `tl=de` clients, and switches the Google Translate fallback link from `sl=lb` to **`sl=de`**.
- **Global custom `<select>` chevron fix:** Applied `appearance: none` with a crisp custom SVG chevron positioned cleanly at `right: 0.7rem` and `padding-right: 2.25rem` on **every** `<select>` element (Chapter filter, Audio playlist, Add Word modal) across light, sepia, and dark themes.

## Previous Highlights (PATCH 1.0.3)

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
