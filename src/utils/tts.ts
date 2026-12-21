// Authentic Luxembourgish Audio Helper (PATCH 1.0.45)
// Priority chain — NEVER uses an English voice:
// 1. Official LOD.lu (Lëtzebuerger Online Dictionnaire) human native audio
//    via https://lod.lu/uploads/AAC/<id>.m4a (and .ogg fallback).
//    Also queries https://lod.lu/api/en/search when CORS permits.
// 2. Native Web Speech API strictly if an `lb` or `de` voice is installed.
// 3. Google Translate TTS strictly with `tl=de` (German approximation).
// 4. Direct backup links: LOD.lu (native human) & Sproochmaschinn.lu (official AI TTS).

let activeAudio: HTMLAudioElement | null = null;
const lodUrlCache = new Map<string, string | null>();

export function getGoogleTranslateUrl(text: string): string {
  const cleaned = text.replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
  return `https://translate.google.com/?sl=de&tl=en&text=${encodeURIComponent(cleaned)}&op=translate`;
}

export function getGoogleTtsDeUrl(
  text: string,
  client: 'tw-ob' | 'gtx' = 'tw-ob'
): string {
  const cleaned = text.replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
  return `https://translate.google.com/translate_tts?ie=UTF-8&tl=de&client=${client}&q=${encodeURIComponent(cleaned)}`;
}

export function getLodUrl(text: string): string {
  const firstTerm = extractHeadword(text);
  return `https://lod.lu/en/?q=${encodeURIComponent(firstTerm)}`;
}

export function getSproochmaschinnUrl(): string {
  return 'https://sproochmaschinn.lu/';
}

export function stopSpeaking(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeakResult {
  ok: boolean;
  source?: 'lod-native' | 'lb-webspeech' | 'de-webspeech' | 'de-google-tts';
  error?: string;
}

function extractHeadword(text: string): string {
  return text
    .split('/')[0]
    .replace(/^(d’|d'|den|de|eng|een|e)\s+/i, '')
    .replace(/[.?!,;:'"()]+/g, '')
    .trim();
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

function tryPlayAudioUrl(url: string, rate = 1): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = url;
    audio.playbackRate = rate;
    activeAudio = audio;

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!ok && activeAudio === audio) {
        audio.pause();
        activeAudio = null;
      }
      resolve(ok);
    };

    const timer = setTimeout(() => finish(false), 4000);

    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      finish(true);
    };
    audio.onerror = () => finish(false);
    audio.play().then(
      () => {
        // Playing started — wait for onended, extend timeout generously
        clearTimeout(timer);
        setTimeout(() => finish(true), 15000);
      },
      () => finish(false)
    );
  });
}

async function resolveLodAudioUrls(rawText: string): Promise<string[]> {
  const headword = extractHeadword(rawText);
  if (!headword || headword.includes(' ')) {
    // LOD lemma files are single words
    return [];
  }

  const cached = lodUrlCache.get(headword.toLowerCase());
  if (cached === null) return [];
  if (cached) return [cached];

  const candidates: string[] = [];

  // 1) Try official LOD public API search to get exact entry ID (works when CORS allows)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(
      `https://lod.lu/api/en/search?query=${encodeURIComponent(headword)}`,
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
    // CORS or network error — fall back to direct lemma URL guesses below
  }

  // 2) Official LOD open-data lemma URL pattern: https://lod.lu/uploads/AAC/<id>.m4a
  const slug = toLodSlug(headword);
  if (slug) {
    candidates.push(`https://lod.lu/uploads/AAC/${slug}1.m4a`);
    candidates.push(`https://lod.lu/uploads/AAC/${slug}.m4a`);
    candidates.push(`https://lod.lu/uploads/AAC/${slug}2.m4a`);
    candidates.push(`https://lod.lu/uploads/OGG/${slug}1.ogg`);
    candidates.push(`https://lod.lu/uploads/OGG/${slug}.ogg`);
  }

  return Array.from(new Set(candidates));
}

async function getVoicesAsync(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return existing;

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish, { once: true });
    setTimeout(finish, 700);
  });
}

function pickStrictVoice(
  voices: SpeechSynthesisVoice[]
): { voice: SpeechSynthesisVoice; source: 'lb-webspeech' | 'de-webspeech' } | null {
  // ONLY accept Luxembourgish (`lb`) or German (`de`). NEVER English.
  const lb = voices.find((v) => v.lang.toLowerCase().startsWith('lb'));
  if (lb) return { voice: lb, source: 'lb-webspeech' };

  const deDE = voices.find((v) => v.lang.toLowerCase() === 'de-de');
  if (deDE) return { voice: deDE, source: 'de-webspeech' };

  const deAny = voices.find((v) => v.lang.toLowerCase().startsWith('de'));
  if (deAny) return { voice: deAny, source: 'de-webspeech' };

  return null;
}

export async function speakLuxembourgish(
  text: string,
  rate = 0.92
): Promise<SpeakResult> {
  const cleaned = text
    .replace(/\s*\/\s*/g, ', ')
    .replace(/d’/g, 'd ')
    .replace(/d'/g, 'd ')
    .trim();
  if (!cleaned) return { ok: false, error: 'Nothing to speak' };

  stopSpeaking();

  // 1) REAL native Luxembourgish human audio from LOD.lu (for single-word lemmas)
  const lodUrls = await resolveLodAudioUrls(text);
  const headwordKey = extractHeadword(text).toLowerCase();
  for (const url of lodUrls) {
    const ok = await tryPlayAudioUrl(url, 1);
    if (ok) {
      if (headwordKey) lodUrlCache.set(headwordKey, url);
      return { ok: true, source: 'lod-native' };
    }
  }
  if (lodUrls.length > 0 && headwordKey) {
    lodUrlCache.set(headwordKey, null);
  }

  // 2) Web Speech API — STRICTLY lb or de only (never English)
  const voices = await getVoicesAsync();
  const match = pickStrictVoice(voices);
  if (match) {
    const ok = await new Promise<boolean>((resolve) => {
      try {
        const utter = new SpeechSynthesisUtterance(cleaned);
        utter.voice = match.voice;
        utter.lang = match.source === 'lb-webspeech' ? match.voice.lang : 'de-DE';
        utter.rate = rate;
        utter.onend = () => resolve(true);
        utter.onerror = () => resolve(false);
        window.speechSynthesis.speak(utter);
      } catch {
        resolve(false);
      }
    });
    if (ok) return { ok: true, source: match.source };
  }

  // 3) Google Translate TTS strictly German (`tl=de`)
  for (const client of ['tw-ob', 'gtx'] as const) {
    const ok = await tryPlayAudioUrl(getGoogleTtsDeUrl(cleaned, client), rate);
    if (ok) return { ok: true, source: 'de-google-tts' };
  }

  // 4) Never play English fallback — show LOD.lu & Sproochmaschinn.lu links
  return {
    ok: false,
    error: 'No native or German voice available in browser. Open LOD.lu or Sproochmaschinn.lu.',
  };
}
