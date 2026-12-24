# Luxem A1 — Personal Study Companion (PATCH 1.7.81)

A personal study workspace for *Schwätzt Dir Lëtzebuergesch? – Niveau A1*, built in an **Office / Google Workspace & Gmail-inspired layout** with **`Playfair Display`** (headings) and **`Jost`** by Owen Earl (body & UI).

## What’s New in PATCH 1.7.81

- **Authorized `luxem.vercel.app` for Firebase Google Sign-In:** Added `https://luxem.vercel.app` to Firebase Auth authorized domains so Google Sign-In works smoothly on both desktop and iPhone.
- **Clearer auth error messages:** Separated `auth/unauthorized-domain` from `auth/popup-blocked` instead of showing a generic popup banner when already in a browser.

## Previous Highlights (PATCH 1.7.8)

- **Cross-device Cloud Sync (Computer ↔ iPhone) via Firebase Auth + Firestore:** Sign in with your Google account to automatically sync custom vocabulary words, flashcard ratings, chapter progress, notes, scratchpad, and translation history in real time across desktop and iPhone. Existing local data is safely merged into the cloud on first sign-in.
- **Google Translate-style separate Translation History drawer:** Added a **`History`** button in the `Translator` view that opens a slide-over drawer with live search, relative timestamps, one-tap reload, per-item delete, and clear-all confirmation — synced across devices when signed in.

## Previous Highlights (PATCH 1.7.75)

- **Varied, natural Auto-fill example sentences (no more repetitive `We ... today.`):** Replaced single templates in `buildStarterExample()` with rich A1 Luxembourgish sentence banks across every POS (`verb` 8 modal+infinitive patterns, `noun` 7, `adj` 6, `number` 4, `phrase` 4, `other` 4), selected deterministically per word.
- **Click `Auto-fill` again to rotate examples:** Added `variantIndex` rotation in `AddVocabModal` so clicking `Auto-fill` again generates a fresh natural sentence + English translation.
- **Real Wiktionary example extraction & cleaner glosses:** `fetchWiktionaryLb()` now pulls real `parsedExamples`/`examples` from Wiktionary when available, and `cleanGlossForSentence()` strips parenthetical notes so translated examples read naturally.

## Previous Highlights (PATCH 1.7.71)

- **iPhone Standalone PWA bottom navigation fix:** Replaced `h-screen` (`100vh`) with `h-dvh w-full` on the root shell and added a dedicated `.mobile-bottom-nav` rule (`@media (display-mode: standalone)`) with `calc(env(safe-area-inset-bottom, 0px) + 10px)` bottom padding and comfortable top/tap spacing so the bottom tab bar sits cleanly above the iPhone Home Indicator instead of sinking too low.

## Previous Highlights (PATCH 1.1.7)

- **Mobile-first responsive layout & PWA support:**
  - Added **`public/manifest.webmanifest`** and crisp high-res app icons (**`icon-192.png`**, **`icon-512.png`**, **`icon-maskable-512.png`**, **`apple-touch-icon.png`** `180×180`) so you can **Add to Home Screen** on both iOS and Android as a standalone app.
  - Added `viewport-fit=cover`, `theme-color`, `apple-mobile-web-app-capable`, and dynamic viewport height (`100dvh`) for notch/Dynamic Island safe areas.
  - Converted the left sidebar into a smooth **slide-over drawer with backdrop** on phones (defaults closed so content is immediately visible).
  - Added a sleek **Mobile Bottom Navigation Bar** (`Home`, `Vocab`, `Translate`, `Ref`, `More`) with safe-area bottom inset.
  - Added a **`PDF` / `Companion` toggle** in `ChapterWorkspace` on phones so both the textbook reader and English companion panel use the full screen cleanly.
  - Standardized responsive horizontal padding (`px-4 py-5 md:px-10 md:py-6`) across every tab.

## Previous Highlights (PATCH 1.1.65)

- **Real CORS-friendly Luxembourgish POS & definitions via Wiktionary API:** Added `fetchWiktionaryLb()` (`en.wiktionary.org/api/rest_v1/page/definition/...`) to **Auto-fill**, providing accurate **`partOfSpeech`** (`Noun`, `Verb`, `Adjective`, `Preposition`, `Adverb`, `Numeral`, `Phrase`, etc.) and clean English definitions even when `LOD.lu` API is blocked by browser CORS.
- **Guaranteed bilingual example sentences (`exampleLu` + `exampleEn`) for ALL parts of speech:** Fixed `buildStarterExample()` which previously returned `{}` (empty) for `other`, `phrase`, and `number`. Every Auto-fill result now populates **both** a Luxembourgish sentence and an English translation.
- **Auto-fill form polish:** Properly clears stale `gender` when resolved POS is non-noun, updates `en` when Auto-fill is clicked, and includes `wiktionary` in the green success banner.

## Previous Highlights (PATCH 1.1.6)

- **Add to Vocab directly from Translator (opens New Word modal):** Added a **`+ Add`** button on both the **LOD.lu Dictionary & Idioms** results and the **Word-by-word LOD.lu breakdown** in `TranslatorView`. Clicking it opens the **Add Personal Word** modal pre-filled with the word, article, gender, POS, IPA, English meaning, and example sentence so you can review or edit anything before saving (with full duplicate checking).

## Previous Highlights (PATCH 1.1.57)

- **Fixed false substring matches in Translator (e.g., `op` → `Zopp`):** Replaced loose `.includes()` matching in `src/utils/lodTranslate.ts` with a strict Unicode word-boundary relevance scorer (`scoreMatch`: exact `100`, `/` variant `90`, whole-word `70`, prefix `40` only when length ≥ 4). Short words like `op`, `an`, `am`, `et`, `de` can **never** falsely match unrelated words containing those letters (`Zopp`, `Land`, `Samschdeg`, etc.). Results are sorted by score descending so exact matches always come first.
- **Expanded A1 prepositions & function words:** Added `op`, `an`, `am`, `aus`, `zu`, `mat`, `fir`, `vun`, `bei`, `iwwer`, `ënner`, `nieft`, `tëscht`, pronouns, question words (`wéi`, `wat`, `wou`, `wéini`, `wien`, `firwat`), and core adverbs to `A1_BUILTIN_REF`.
- **Live single-word fallback in Translator:** When `LOD.lu` API is CORS-blocked and local indexes have 0 matches, single words now fall back to live text-only translation (`source: 'live-translate'`) instead of returning empty or wrong substring matches.

## Previous Highlights (PATCH 1.1.55)

- **Fixed `Auto-fill` for ANY Luxembourgish word (e.g., `Kombinéiert`):** Previously, when `lod.lu/api/en/*` was blocked by browser CORS (even while native `<audio>` played successfully), Auto-fill fell back to `smart-estimate` with **no English meaning** and **no English example translation**. Added a CORS-friendly live text-only LB→EN translation fallback (`fetchLiveLbToEn` via Google Translate — **zero TTS**) that populates both the **English meaning** and the **translated English example sentence** for *every* word outside the built-in A1 list.
- **Fixed capitalized verb detection (`-éiert` / `-éieren`):** `analyzeWordHeuristics()` now checks `-éiert`/`-éieren` and resolved verb lemmas *before* assuming a capitalized word is a noun — fixing **`Kombinéiert`**, **`Lauschtert`**, **`Schreift`**, **`Liest`**, **`Markéiert`**, etc. Starter verb examples now use the infinitive lemma (e.g., `Mir kombinéieren haut.` → `We combine today.`).

## Previous Highlights (PATCH 1.1.5)

- **Bidirectional `LOD.lu` Audio ↔ Auto-fill bridge:** `src/utils/tts.ts` and `src/utils/vocabAssist.ts` now share verified `LOD.lu` article IDs (`getCachedLodArticleId` / `setCachedLodArticleId` / `extractLodIdFromAudioUrl`). Whenever a word’s native audio plays on `LOD.lu`, its exact article ID (e.g., `FRO1`, `WUERT1`, `COURS1`) is reused immediately by **Auto-fill** to fetch `/api/en/entry/{ID}` directly — and vice versa. Auto-fill also reuses `generateLemmaCandidates`, exact-match `queryLodApiIds`, and canonical slug IDs (`{slug}1`, `{slug}2`, `{slug}3`).

## Previous Highlights (PATCH 1.1.4)

- **Collapsible accent bars:** Special accented characters (`ä ë é è ê à â ç ô ö ü ’` and uppercase) are now hidden behind a compact **`Accents (ä ë é …)`** toggle in **Translator**, **Typing mode**, and **Add/Edit Word**.
- **Proper noun skipping:** Names and countries (e.g., `Alex`, `Paul`, `Thailand`) are skipped from `LOD.lu` lookup in both Translator and Auto-fill.
- **Improved `LOD.lu` meaning extraction & smarter Auto-fill:** Added deep `lodHelpers.ts` parsing, expanded `A1_BUILTIN_REF` (including `Fro`, `Kapitel`, `Cours`, `Lëtzebuergesch`), fixed `Lëtzebuergesch` POS detection (`adj` with dual-use note), and generated starter A1 example sentences when neither LOD nor the built-in dict provides one.
- **Edit custom words:** Custom vocabulary entries can now be edited from both the Vocab table (`Pencil` icon) and the word detail popup card.
- **Chapter-grouped A–Z sorting:** Vocab Table mode now sorts words alphabetically **A–Z** within each chapter (`K1` → `K6`, `WK1`, `WK2`, `CMD`).
- **Layout & alignment fixes:** Unified horizontal margins (`max-w-5xl`, `px-6 py-6 md:px-10`) across all tabs, matched `Again only` / `Shuffle` button heights to the Search input, and aligned the `Article` input row with `Luxembourgish *` in the Add/Edit modal.
- **A1 Sounds, Accents & Numbers 0–100:** Added clear tables for vowels, accents/diphthongs, consonants, and numbers 0–100 with counting rules (and native `LOD.lu` audio) inside **Orthografie 2020**.

## Previous Highlights (PATCH 1.1.3)

- **Delete confirmation modal:** Deleting a custom word in `VocabView` now always asks for confirmation before removing it.
- **Full upper & lowercase accent bar in Typing mode:** Added complete Luxembourgish and loanword accents (`ä ë é è ê à â ç ô ö ü ’` and `Ä Ë É È Ê À Â Ç Ô Ö Ü`) directly below the typing input.
- **Removed `Recent:` history from Translator.**
- **Parallel sentence translation + progressive `LOD.lu` word breakdown:** Full sentences now load first via **Google Translate** (text-only — zero English TTS) while **every word** resolves independently and progressively from **`LOD.lu`** in parallel so the user sees the full meaning immediately.

## Previous Highlights (PATCH 1.1.2)

- **New `Translator` tab (`TranslatorView.tsx` + `src/utils/lodTranslate.ts`):** Bidirectional **Luxembourgish → English** and **English → Luxembourgish** dictionary lookup powered strictly by **`LOD.lu`** (`/api/en/search`, `/api/en/translations`, `/api/en/entry/{id}`), curated everyday idioms (`Wéi geet et?`, `Keng Ursaach`, `Et ass mer egal`, `Ech hunn Honger / Duuscht`, etc.), and your full A1 vocabulary + `CMD` index — **zero Google Translate**.
- **Rich result cards:** Native `LOD.lu` speaker button, IPA, gender `?` tooltip, idiom notes, Copy button, direct `LOD.lu` article link (`/artikel/{ID}?lemma=...`), accent buttons (`ë é ä ’`), quick examples, and recent lookup chips.

## Previous Highlights (PATCH 1.1.1)

- **Fixed single-letter word audio (`a`, `e`, `d`):** Removed the `length >= 2` filter inside `generateLemmaCandidates` that previously skipped 1-letter Luxembourgish words like **`a`** (*and*, e.g. in `Lauschtert a schwätzt no`). Now maps short Eifeler-Regel forms (`a` → `an`/`a`, `e` → `een`/`en`/`e`), raises the load timeout to `4.5s`, and stops permanently caching transient failures.
- **Commands added to Vocab & Practice:** All textbook commands (`INSTRUCTIONS`) are now included as `CMD` items inside **Vocab & Practice** (searchable in Table, popup card, **Flashcards**, and **Typing** modes with a dedicated **`CMD`** filter pill).
- **New `Links & Downloads` tab (`LinksView.tsx`):** Centralized official links for `sdl.inll.lu`, per-chapter CD audio / `Zousazmaterial` / `Léisungen` downloads (`K1`–`K6`, `WK1`–`WK2`), `Orthografie 2020`, `Commentaire zum Buch`, `LOD.lu`, `Sproochmaschinn.lu`, and `Spellchecker.lu`.

## Previous Highlights (PATCH 1.1.0)

- **Reinforced `LOD.lu` plural & lemma resolver (`src/utils/tts.ts`):** Added 60+ irregular Luxembourgish plural-to-singular mappings (e.g., **`Wierder` → `Wuert`**, `Bicher` → `Buch`, `Haiser` → `Haus`, `Länner` → `Land`, `Deeg` → `Dag`, `Zich` → `Zuch`, `Sätz` → `Saz`, `Féiss` → `Fouss`) plus reverse-umlaut & reverse-diphthong stem mutation rules (`ie ↔ ue/ou/u`, `ä ↔ a`, `äi ↔ au`, final devoicing `d ↔ t`) for unknown words.
- **Exact-match LOD API preference & homonym indices:** Prefers exact lemma matches from `lod.lu/api/en/search` and checks homonym audio files `1`, `2`, and `3`.
- **Smart lemma-aware duplicate check:** `findDuplicateVocab` now compares resolved lemmas so adding `Wierder` warns if `Wuert` is already in your word list.

## Previous Highlights (PATCH 1.0.9)

- **Duplicate word detection in Add Word:** Typing a word that already exists (ignoring case, articles like `de/den/d’`, or `/` variants) shows a clear warning with its chapter and meaning and prevents adding duplicates.
- **Upgraded `LOD.lu` Auto-fill (IPA & English meaning):** Expanded `LOD.lu` Public API parsing (`ipa`, `phonetic`, `translations.en`, `meanings`, `senses`, `examples`), added a curated built-in A1 LOD-aligned reference dictionary (`Buch`, `léieren`, `frou`, days of the week, numbers, food, etc.), and refined the offline IPA estimator so learners can fill both IPA and English meaning even when unsure.

## Previous Highlights (PATCH 1.0.8)

- **Smart Auto-fill in Add Word (`src/utils/vocabAssist.ts`):** Type any Luxembourgish word and click **Auto-fill** to populate IPA, part of speech (`noun` / `verb` / `adj` / `phrase` / `number`), article, and gender — trying the official `LOD.lu` Public API first and falling back cleanly to offline Luxembourgish heuristics.
- **Word Detail Popup Card (`VocabDetailModal.tsx`):** Click any vocabulary word in the **Table** or **Chapter Workspace** to focus on that single word with large `Playfair Display` typography, IPA, native `LOD.lu` audio, example sentence, Copy, `LOD.lu` link, quick mastery rating, and `← / →` navigation.
- **Typing Practice & Flexible Practice Decks (`VocabView.tsx`):** Practice via **Flashcards** or **Typing** (with accent buttons `ë é ä ’`, hints, and live score). Build custom sessions by picking **10 words**, **20 words**, or **All**, and selecting **1–2 chapters** (`K1`–`K6`) plus **Again only** and **Shuffle**.

## Previous Highlights (PATCH 1.0.7)

- **Elegant subtle UI sound effects (no settings clutter):** Added a lightweight Web Audio API synthesizer (`src/utils/sfx.ts`) providing soft tactile clicks for navigation/tabs, a silky paper-flip sound for Flashcards, and warm subtle chimes for `Again / Good / Easy` ratings.
- **New 1:1 transparent `Lu.` icon (dark-mode ready):** Updated `public/favicon.png`, `public/apple-touch-icon.png`, and `public/logo.png` to a clean serif **`Lu.`** monogram in steel blue (`#3478B5`) and vermilion red (`#DC4C46`) with transparent background — crisp on both light and dark browser tabs. The webpage header wordmark remains unchanged.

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
