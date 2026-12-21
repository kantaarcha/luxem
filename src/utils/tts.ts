// Strict LOD.lu Native Luxembourgish Audio Player (PATCH 1.0.47)
// - ZERO Web Speech API (`speechSynthesis` completely removed)
// - ZERO Google Translate TTS (`translate_tts` completely removed)
// - NEVER plays English voice under any circumstance.
// - Splits slash-separated variants (`jo / neen`, `Bus / Tram / Zuch`) and
//   short 2-3 word entries into individual terms and plays LOD.lu recordings sequentially.
// - If a term has no playable LOD.lu audio, stays silent and returns missingTerms
//   so the UI can show direct per-term LOD.lu and Sproochmaschinn.lu links.

let activeAudio: HTMLAudioElement | null = null;
let stopRequested = false;
const lodUrlCache = new Map<string, string | null>();

export function getLodUrl(term: string): string {
  const cleaned = cleanSingleTerm(term);
  return `https://lod.lu/en/?q=${encodeURIComponent(cleaned)}`;
}

export function getSproochmaschinnUrl(): string {
  return 'https://sproochmaschinn.lu/';
}

export function stopSpeaking(): void {
  stopRequested = true;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
}

export function cleanSingleTerm(raw: string): string {
  return raw
    .replace(/^(d’|d'|den|de|eng|een|e)\s+/i, '')
    .replace(/[.?!,;:'"()]+/g, '')
    .trim();
}

/**
 * Splits a Luxembourgish entry into lookup terms for LOD.lu:
 * - If it contains `/` (e.g. "Bus / Tram / Zuch", "jo / neen"), split on `/` and keep up to 4 terms.
 * - Else if it has 2–3 words (e.g. "et reent", "Kräizt un"), return each word sequentially.
 * - Else return the single cleaned headword.
 */
export function splitTermsForLod(rawText: string): string[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (trimmed.includes('/')) {
    return trimmed
      .split('/')
      .map((part) => cleanSingleTerm(part))
      .filter((part) => part.length > 0)
      .slice(0, 4);
  }

  const words = trimmed
    .replace(/^(d’|d'|den|de|eng|een|e)\s+/i, '')
    .split(/\s+/)
    .map((w) => cleanSingleTerm(w))
    .filter((w) => w.length > 0);

  if (words.length >= 1 && words.length <= 3) {
    return words;
  }

  // Longer sentence (> 3 words): no single LOD lemma audio — return empty so caller opens Sproochmaschinn/LOD
  return [];
}

function toLodSlug(word: string): string {
  return word
    .toLowerCase()
    .replace(/ä/g, 'a')
    .replace(/ë/g, 'e')
    .replace(/é/g, 'e')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]/g, '');
}

function tryPlayAudioUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (stopRequested) {
      resolve(false);
      return;
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = url;
    activeAudio = audio;

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(loadTimer);
      clearTimeout(maxTimer);
      if (activeAudio === audio) {
        if (!ok) audio.pause();
        activeAudio = null;
      }
      resolve(ok);
    };

    const loadTimer = setTimeout(() => finish(false), 3500);
    let maxTimer: ReturnType<typeof setTimeout> | undefined;

    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
    audio.play().then(
      () => {
        clearTimeout(loadTimer);
        maxTimer = setTimeout(() => finish(true), 12000);
      },
      () => finish(false)
    );
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function resolveLodAudioUrls(term: string): Promise<string[]> {
  const key = term.toLowerCase();
  const cached = lodUrlCache.get(key);
  if (cached === null) return [];
  if (cached) return [cached];

  const candidates: string[] = [];

  // 1) Try official LOD public API search to get exact entry ID (when CORS allows)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(
      `https://lod.lu/api/en/search?query=${encodeURIComponent(term)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const items: unknown[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data?.entries)
            ? data.entries
            : [];
      for (const item of items.slice(0, 3)) {
        const rec = item as Record<string, unknown>;
        const id =
          typeof rec.id === 'string'
            ? rec.id
            : typeof rec.lod_id === 'string'
              ? rec.lod_id
              : typeof rec.slug === 'string'
                ? rec.slug
                : null;
        if (id) {
          const lower = id.toLowerCase();
          candidates.push(`https://lod.lu/uploads/AAC/${lower}.m4a`);
          candidates.push(`https://lod.lu/uploads/OGG/${lower}.ogg`);
        }
      }
    }
  } catch {
    // CORS or network error — try direct LOD lemma file pattern below
  }

  // 2) Official LOD open-data lemma URL pattern: https://lod.lu/uploads/AAC/<id>.m4a
  const slug = toLodSlug(term);
  if (slug) {
    candidates.push(`https://lod.lu/uploads/AAC/${slug}1.m4a`);
    candidates.push(`https://lod.lu/uploads/AAC/${slug}.m4a`);
    candidates.push(`https://lod.lu/uploads/AAC/${slug}2.m4a`);
    candidates.push(`https://lod.lu/uploads/OGG/${slug}1.ogg`);
    candidates.push(`https://lod.lu/uploads/OGG/${slug}.ogg`);
  }

  return Array.from(new Set(candidates));
}

export interface SpeakResult {
  ok: boolean;
  source?: 'lod-native';
  playedTerms: string[];
  missingTerms: string[];
  isLongSentence?: boolean;
}

export async function speakLuxembourgish(
  text: string,
  onProgress?: (term: string, index: number, total: number) => void
): Promise<SpeakResult> {
  stopSpeaking();
  stopRequested = false;

  const terms = splitTermsForLod(text);
  if (terms.length === 0) {
    return {
      ok: false,
      playedTerms: [],
      missingTerms: [],
      isLongSentence: text.trim().split(/\s+/).length > 3,
    };
  }

  const playedTerms: string[] = [];
  const missingTerms: string[] = [];

  for (let i = 0; i < terms.length; i++) {
    if (stopRequested) break;
    const term = terms[i];
    onProgress?.(term, i + 1, terms.length);

    const urls = await resolveLodAudioUrls(term);
    let played = false;

    for (const url of urls) {
      if (stopRequested) break;
      const ok = await tryPlayAudioUrl(url);
      if (ok) {
        lodUrlCache.set(term.toLowerCase(), url);
        played = true;
        break;
      }
    }

    if (played) {
      playedTerms.push(term);
      if (i < terms.length - 1 && !stopRequested) {
        await sleep(240);
      }
    } else if (!stopRequested) {
      lodUrlCache.set(term.toLowerCase(), null);
      missingTerms.push(term);
    }
  }

  return {
    ok: playedTerms.length > 0,
    source: playedTerms.length > 0 ? 'lod-native' : undefined,
    playedTerms,
    missingTerms,
  };
}
