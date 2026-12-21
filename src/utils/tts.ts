// Strict LOD.lu Native Luxembourgish Audio & Article Helper (PATCH 1.0.6)
// - ZERO Web Speech API (`speechSynthesis` completely removed)
// - ZERO Google Translate TTS (`translate_tts` completely removed)
// - Uses the exact official LOD.lu article URL format:
//     https://lod.lu/artikel/{LOD_ID}?lemma={encodeURIComponent(lemma)}
//   e.g. https://lod.lu/artikel/ENTSCHELLEGEN1?lemma=entsch%C3%ABllegen
// - Resolves inflected/conjugated forms (noun/verb/adjective) to base dictionary lemmas
//   and retries smart lemma candidates & homonym IDs (1, 2, 3) when needed.
// - Splits slash-separated variants (`jo / neen`, `Bus / Tram / Zuch`) and short
//   2-3 word entries into individual terms and plays LOD.lu recordings sequentially.

let activeAudio: HTMLAudioElement | null = null;
let stopRequested = false;
const lodUrlCache = new Map<string, string | null>();
const lodIdCache = new Map<string, string>();

/**
 * Known mappings from inflected/imperative/phrase forms in A1 lessons
 * to their official LOD.lu base dictionary lemma (lowercase).
 */
const LOD_LEMMA_MAP: Record<string, string> = {
  // Greetings & Chapter 1
  entschëllegt: 'entschëllegen',
  entschellegt: 'entschëllegen',
  entschëllegen: 'entschëllegen',
  moien: 'moien',
  äddi: 'äddi',
  merci: 'merci',
  heet: 'heeschen',
  heescht: 'heeschen',
  kënns: 'kommen',
  kënnt: 'kommen',
  schwätzt: 'schwätzen',
  schwatzen: 'schwätzen',
  sinn: 'sinn',
  bass: 'sinn',
  ass: 'sinn',
  sidd: 'sinn',
  // Chapter 2
  hunn: 'hunn',
  hues: 'hunn',
  huet: 'hunn',
  hutt: 'hunn',
  wunnt: 'wunnen',
  schafft: 'schaffen',
  // Chapter 3
  iesst: 'iessen',
  drénkt: 'drénken',
  kascht: 'kaschten',
  // Chapter 4
  stinn: 'opstoen',
  steet: 'opstoen',
  geet: 'goen',
  ginn: 'goen',
  gitt: 'goen',
  // Chapter 5
  reent: 'reenen',
  schéngt: 'schéngen',
  spadséieren: 'spadséieren',
  // Chapter 6
  lénks: 'lénks',
  riets: 'riets',
  riichtaus: 'riichtaus',
  // Textbook Instruction commands (imperatives -> infinitive lemmas)
  lauschtert: 'lauschteren',
  liest: 'liesen',
  schreift: 'schreiwen',
  notéiert: 'notéieren',
  kräizt: 'ukräizen',
  'kräizt un': 'ukräizen',
  verbënnt: 'verbannen',
  ergänzt: 'ergänzen',
  sicht: 'sichen',
  wielt: 'auswielen',
  'wielt aus': 'auswielen',
  sortéiert: 'sortéieren',
  ënnersträicht: 'ënnersträichen',
  markéiert: 'markéieren',
  äntwert: 'äntweren',
  beäntwert: 'beäntweren',
  vergläicht: 'vergläichen',
  spillt: 'spillen',
  sammelt: 'sammelen',
  // Multi-word common phrases mapped to primary lookup lemma
  'wéi geet et': 'goen',
  'wann ech gelift': 'gelift',
  'wéi vill kascht dat': 'kaschten',
  'wéi spéit ass et': 'spéit',
  'et reent': 'reenen',
  'd’sonn schéngt': 'schéngen',
  'd sonn schéngt': 'schéngen',
  'spadséieren goen': 'spadséieren',
  'lauschtert a schwätzt no': 'noschwätzen',
  'spillt den dialog': 'spillen',
};

export function cleanSingleTerm(raw: string): string {
  return raw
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

/**
 * Generates an official LOD.lu article ID from a lemma.
 * Example: "entschëllegen" -> "ENTSCHELLEGEN1"
 */
export function toLodArticleId(lemma: string): string {
  const slug = toLodSlug(lemma);
  if (!slug) return '';
  return `${slug.toUpperCase()}1`;
}

/**
 * Resolves an input word/form to its best dictionary lemma.
 */
export function resolveLemma(raw: string): string {
  const cleaned = cleanSingleTerm(raw).toLowerCase();
  if (!cleaned) return '';
  return LOD_LEMMA_MAP[cleaned] ?? cleaned;
}

/**
 * Generates smart fallback lemma candidates when an exact lookup fails
 * (handles inflected nouns, verbs, and adjectives).
 */
export function generateLemmaCandidates(raw: string): string[] {
  const cleaned = cleanSingleTerm(raw).toLowerCase();
  if (!cleaned) return [];

  const set = new Set<string>();
  const mapped = LOD_LEMMA_MAP[cleaned];
  if (mapped) set.add(mapped);
  set.add(cleaned);

  // Verb imperatives / 3rd-person singular ending in -t or -st -> try infinitive -en
  if (cleaned.length > 3 && cleaned.endsWith('st')) {
    const stem = cleaned.slice(0, -2);
    set.add(`${stem}en`);
    set.add(stem);
  } else if (cleaned.length > 3 && cleaned.endsWith('t')) {
    const stem = cleaned.slice(0, -1);
    set.add(`${stem}en`);
    set.add(`${stem}n`);
    // Common consonant alternation in Luxembourgish: f -> w (schreift -> schreiwen)
    if (stem.endsWith('f')) {
      set.add(`${stem.slice(0, -1)}wen`);
    }
    set.add(stem);
  }

  // Plural nouns ending in -en / -er / -s -> try singular base
  if (cleaned.length > 4 && cleaned.endsWith('en')) {
    set.add(cleaned.slice(0, -2));
  }
  if (cleaned.length > 4 && cleaned.endsWith('er')) {
    set.add(cleaned.slice(0, -2));
  }
  if (cleaned.length > 3 && cleaned.endsWith('s')) {
    set.add(cleaned.slice(0, -1));
  }

  return Array.from(set).filter((c) => c.length > 0);
}

/**
 * Builds the exact official LOD.lu article URL format:
 *   https://lod.lu/artikel/{LOD_ID}?lemma={encodeURIComponent(lemma)}
 * Example:
 *   getLodUrl('Entschëllegt') -> "https://lod.lu/artikel/ENTSCHELLEGEN1?lemma=entsch%C3%ABllegen"
 */
export function getLodUrl(term: string, explicitArticleId?: string): string {
  const firstPart = term.split('/')[0] ?? term;
  const lemma = resolveLemma(firstPart);
  if (!lemma) return 'https://lod.lu/';

  const cachedId = lodIdCache.get(lemma);
  const articleId = (explicitArticleId || cachedId || toLodArticleId(lemma)).toUpperCase();
  return `https://lod.lu/artikel/${encodeURIComponent(articleId)}?lemma=${encodeURIComponent(lemma)}`;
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

/**
 * Splits a Luxembourgish entry into lookup terms for LOD.lu:
 * - If it contains `/` (e.g. "Bus / Tram / Zuch", "jo / neen"), split on `/` and keep up to 4 terms.
 * - Else if the whole phrase maps in LOD_LEMMA_MAP (e.g. "Kräizt un" -> "ukräizen"), return that lemma.
 * - Else if it has 2–3 words (e.g. "et reent"), return each word sequentially.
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

  const normalized = cleanSingleTerm(trimmed).toLowerCase();
  if (LOD_LEMMA_MAP[normalized]) {
    return [LOD_LEMMA_MAP[normalized]];
  }

  const words = trimmed
    .replace(/^(d’|d'|den|de|eng|een|e)\s+/i, '')
    .split(/\s+/)
    .map((w) => cleanSingleTerm(w))
    .filter((w) => w.length > 0);

  if (words.length >= 1 && words.length <= 3) {
    return words;
  }

  // Longer sentence (> 3 words): no single LOD lemma audio — caller offers Sproochmaschinn
  return [];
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

    const loadTimer = setTimeout(() => finish(false), 3200);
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

async function queryLodApiIds(lemma: string): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(
      `https://lod.lu/api/en/search?query=${encodeURIComponent(lemma)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const items: unknown[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.entries)
          ? data.entries
          : [];
    const ids: string[] = [];
    for (const item of items.slice(0, 4)) {
      const rec = item as Record<string, unknown>;
      const id =
        typeof rec.id === 'string'
          ? rec.id
          : typeof rec.lod_id === 'string'
            ? rec.lod_id
            : typeof rec.slug === 'string'
              ? rec.slug
              : null;
      if (id) ids.push(id.toUpperCase());
    }
    if (ids[0]) {
      lodIdCache.set(lemma.toLowerCase(), ids[0]);
    }
    return ids;
  } catch {
    return [];
  }
}

async function resolveLodAudioUrls(rawTerm: string): Promise<string[]> {
  const key = cleanSingleTerm(rawTerm).toLowerCase();
  const cached = lodUrlCache.get(key);
  if (cached === null) return [];
  if (cached) return [cached];

  const lemmaCandidates = generateLemmaCandidates(rawTerm);
  const urls: string[] = [];

  // 1) Query LOD API with each lemma candidate (starting from base mapped lemma)
  for (const lemma of lemmaCandidates.slice(0, 3)) {
    const apiIds = await queryLodApiIds(lemma);
    for (const id of apiIds) {
      const lower = id.toLowerCase();
      urls.push(`https://lod.lu/uploads/AAC/${lower}.m4a`);
      urls.push(`https://lod.lu/uploads/OGG/${lower}.ogg`);
    }
    if (apiIds.length > 0) break;
  }

  // 2) Official LOD open-data lemma audio paths using candidate slugs & homonym indices (1, 2, 3)
  for (const lemma of lemmaCandidates.slice(0, 3)) {
    const slug = toLodSlug(lemma);
    if (!slug) continue;
    urls.push(`https://lod.lu/uploads/AAC/${slug}1.m4a`);
    urls.push(`https://lod.lu/uploads/AAC/${slug}2.m4a`);
    urls.push(`https://lod.lu/uploads/AAC/${slug}.m4a`);
    urls.push(`https://lod.lu/uploads/OGG/${slug}1.ogg`);
    urls.push(`https://lod.lu/uploads/OGG/${slug}2.ogg`);
  }

  return Array.from(new Set(urls));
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
    const displayLemma = resolveLemma(term);
    onProgress?.(displayLemma, i + 1, terms.length);

    const urls = await resolveLodAudioUrls(term);
    let played = false;

    for (const url of urls) {
      if (stopRequested) break;
      const ok = await tryPlayAudioUrl(url);
      if (ok) {
        lodUrlCache.set(cleanSingleTerm(term).toLowerCase(), url);
        played = true;
        break;
      }
    }

    if (played) {
      playedTerms.push(displayLemma);
      if (i < terms.length - 1 && !stopRequested) {
        await sleep(240);
      }
    } else if (!stopRequested) {
      lodUrlCache.set(cleanSingleTerm(term).toLowerCase(), null);
      missingTerms.push(displayLemma);
    }
  }

  return {
    ok: playedTerms.length > 0,
    source: playedTerms.length > 0 ? 'lod-native' : undefined,
    playedTerms,
    missingTerms,
  };
}
