// Strict LOD.lu Native Luxembourgish Audio & Article Helper (PATCH 1.1.0)
// - ZERO Web Speech API (`speechSynthesis` completely removed)
// - ZERO Google Translate TTS (`translate_tts` completely removed)
// - Uses the exact official LOD.lu article URL format:
//     https://lod.lu/artikel/{LOD_ID}?lemma={encodeURIComponent(lemma)}
//   e.g. https://lod.lu/artikel/ENTSCHELLEGEN1?lemma=entsch%C3%ABllegen
// - Reinforced Luxembourgish morphological lemma resolver:
//   handles irregular plurals (e.g. Wierder -> Wuert, Bicher -> Buch, Haiser -> Haus,
//   Länner -> Land, Deeg -> Dag, Zich -> Zuch), umlaut/diphthong reverse-mutations,
//   conjugated verb forms, imperatives, and adjective endings.
// - ALWAYS reads every word in multi-word phrases & `/` variants sequentially.

let activeAudio: HTMLAudioElement | null = null;
let stopRequested = false;
const lodUrlCache = new Map<string, string | null>();
const lodIdCache = new Map<string, string>();

/**
 * Curated mappings from inflected, conjugated, imperative, and irregular plural forms
 * directly to their official LOD.lu base dictionary lemma (lowercase).
 */
const LOD_LEMMA_MAP: Record<string, string> = {
  // === Irregular & Common Plurals -> Singular Lemmas ===
  wierder: 'wuert',
  bicher: 'buch',
  haiser: 'haus',
  kanner: 'kand',
  kinder: 'kand',
  männer: 'mann',
  fraen: 'fra',
  deeg: 'dag',
  sätz: 'saz',
  biller: 'bild',
  dierfer: 'duerf',
  gäert: 'gaart',
  plazen: 'plaz',
  stied: 'stad',
  sproochen: 'sprooch',
  froen: 'fro',
  äntwerten: 'äntwert',
  lücken: 'lück',
  texter: 'text',
  exercicer: 'exercice',
  dialoger: 'dialog',
  nimm: 'numm',
  bridder: 'brudder',
  briddere: 'brudder',
  schwësteren: 'schwëster',
  frënn: 'frënd',
  zänn: 'zant',
  féiss: 'fouss',
  hänn: 'hand',
  äerm: 'aarm',
  beem: 'bam',
  blieder: 'blat',
  dëscher: 'dësch',
  still: 'stull',
  fënsteren: 'fënster',
  dieren: 'dier',
  kleeder: 'kleed',
  äppel: 'apel',
  stëfter: 'stëft',
  briefer: 'bréif',
  statiounen: 'statioun',
  minuten: 'minutt',
  minutten: 'minutt',
  stonnen: 'stonn',
  joren: 'joer',
  méint: 'mount',
  wochen: 'woch',
  länner: 'land',
  nummeren: 'nummer',
  verben: 'verb',
  adjektiver: 'adjektiv',
  optiounen: 'optioun',
  informatiounen: 'informatioun',
  reiefollegen: 'reiefolleg',
  busser: 'bus',
  zich: 'zuch',
  fligeren: 'fliger',
  glieser: 'glas',
  tassen: 'tass',
  telleren: 'teller',
  gäscht: 'gaascht',
  dokteren: 'dokter',
  studenten: 'student',
  proffen: 'proff',
  aueren: 'auer',
  wunnengen: 'wunneng',
  rechnungen: 'rechnung',
  adressen: 'adress',
  familljen: 'famill',
  kichenen: 'kichen',
  zëmmeren: 'zëmmer',
  spadséiergäng: 'spadséiergang',
  gedrénks: 'gedrénks',

  // === Greetings & Core Verbs (Conjugated / Imperative -> Infinitive) ===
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
  kommen: 'kommen',
  schwätzt: 'schwätzen',
  schwatzen: 'schwätzen',
  schwätz: 'schwätzen',
  sinn: 'sinn',
  bass: 'sinn',
  ass: 'sinn',
  sidd: 'sinn',
  hunn: 'hunn',
  hues: 'hunn',
  huet: 'hunn',
  hutt: 'hunn',
  wunnt: 'wunnen',
  schafft: 'schaffen',
  iesst: 'iessen',
  iessen: 'iessen',
  drénkt: 'drénken',
  drénken: 'drénken',
  kascht: 'kaschten',
  stinn: 'opstoen',
  steet: 'opstoen',
  geet: 'goen',
  ginn: 'goen',
  gitt: 'goen',
  reent: 'reenen',
  schéngt: 'schéngen',
  spadséieren: 'spadséieren',
  lénks: 'lénks',
  riets: 'riets',
  riichtaus: 'riichtaus',

  // === Textbook Instruction Commands (Imperative -> Infinitive) ===
  lauschtert: 'lauschteren',
  liest: 'liesen',
  schreift: 'schreiwen',
  notéiert: 'notéieren',
  kräizt: 'ukräizen',
  verbënnt: 'verbannen',
  ergänzt: 'ergänzen',
  sicht: 'sichen',
  wielt: 'auswielen',
  sortéiert: 'sortéieren',
  ënnersträicht: 'ënnersträichen',
  markéiert: 'markéieren',
  äntwert: 'äntweren',
  beäntwert: 'beäntweren',
  vergläicht: 'vergläichen',
  spillt: 'spillen',
  sammelt: 'sammelen',
  bestellen: 'bestellen',
  bestellt: 'bestellen',
  kombinéiert: 'kombinéieren',
  kombineiert: 'kombinéieren',
  kombinéieren: 'kombinéieren',
  a: 'an',
  e: 'een',

  // Keep single-word mappings only so multi-word phrases are ALWAYS read word-by-word
};

export function cleanSingleTerm(raw: string): string {
  return raw
    .replace(/^(d’|d')\s*/i, '')
    .replace(/^(den|de|eng|een|e)\s+/i, '')
    .replace(/[.?!,;:'"()]+/g, '')
    .trim();
}

export function toLodSlug(word: string): string {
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
 * Example: "entschëllegen" -> "ENTSCHELLEGEN1", "Wuert" -> "WUERT1"
 */
export function toLodArticleId(lemma: string): string {
  const slug = toLodSlug(lemma);
  if (!slug) return '';
  return `${slug.toUpperCase()}1`;
}

/**
 * Extracts a LOD.lu article ID from a verified audio URL.
 * Example: "https://lod.lu/uploads/AAC/wuert1.m4a" -> "WUERT1"
 */
export function extractLodIdFromAudioUrl(url: string): string | undefined {
  const match = url.match(/\/(?:AAC|OGG)\/([a-z0-9]+)\.(?:m4a|ogg)(?:\?|$)/i);
  return match?.[1] ? match[1].toUpperCase() : undefined;
}

/**
 * Returns a verified LOD.lu article ID previously discovered by audio playback
 * or Auto-fill/dictionary lookup (checking exact term + lemma candidates).
 */
export function getCachedLodArticleId(rawTerm: string): string | undefined {
  const cleaned = cleanSingleTerm(rawTerm).toLowerCase();
  if (!cleaned) return undefined;

  const directId = lodIdCache.get(cleaned);
  if (directId) return directId;

  const directUrl = lodUrlCache.get(cleaned);
  if (directUrl) {
    const id = extractLodIdFromAudioUrl(directUrl);
    if (id) {
      lodIdCache.set(cleaned, id);
      return id;
    }
  }

  for (const candidate of generateLemmaCandidates(rawTerm)) {
    const cid = lodIdCache.get(candidate);
    if (cid) return cid;
    const curl = lodUrlCache.get(candidate);
    if (curl) {
      const id = extractLodIdFromAudioUrl(curl);
      if (id) {
        lodIdCache.set(candidate, id);
        return id;
      }
    }
  }

  return undefined;
}

/**
 * Stores a verified LOD.lu article ID in the shared cache so both audio playback
 * and Auto-fill reuse it immediately without redundant searches.
 */
export function setCachedLodArticleId(rawTerm: string, articleId: string): void {
  const cleaned = cleanSingleTerm(rawTerm).toLowerCase();
  const id = articleId.trim().toUpperCase();
  if (!cleaned || !id) return;
  lodIdCache.set(cleaned, id);
  const lemma = resolveLemma(rawTerm);
  if (lemma) lodIdCache.set(lemma, id);
}

/**
 * Resolves an input word/form to its best dictionary lemma.
 */
export function resolveLemma(raw: string): string {
  const cleaned = cleanSingleTerm(raw).toLowerCase();
  if (!cleaned) return '';
  if (LOD_LEMMA_MAP[cleaned]) return LOD_LEMMA_MAP[cleaned];
  // Very productive Luxembourgish verb class: -éieren (kombinéiert -> kombinéieren, reservéiert -> reservéieren)
  if (cleaned.length > 5 && cleaned.endsWith('éiert')) {
    return `${cleaned.slice(0, -1)}en`;
  }
  return cleaned;
}

/**
 * Applies Luxembourgish reverse-umlaut & reverse-diphthong rules to a stem
 * to recover singular dictionary forms (e.g. "wierd" -> "wuert", "hais" -> "haus", "länn" -> "land").
 */
function reverseStemMutations(stem: string): string[] {
  const out = new Set<string>();
  const s = stem.toLowerCase();

  // Reverse diphthong / vowel mutations common in Luxembourgish plurals
  const mutations: Array<[RegExp, string[]]> = [
    [/ie/g, ['ue', 'ou', 'o', 'u', 'é']],
    [/äi/g, ['au', 'a']],
    [/ai/g, ['au', 'a']],
    [/éi/g, ['ou', 'o', 'u']],
    [/ä/g, ['a']],
    [/ë/g, ['u', 'o', 'a']],
    [/i/g, ['u']],
    [/e/g, ['a', 'o']],
  ];

  for (const [pattern, replacements] of mutations) {
    if (pattern.test(s)) {
      for (const rep of replacements) {
        const mutated = s.replace(pattern, rep);
        if (mutated !== s && mutated.length >= 2) {
          out.add(mutated);
          // Final devoicing recovery (d <-> t)
          if (mutated.endsWith('d')) out.add(`${mutated.slice(0, -1)}t`);
          if (mutated.endsWith('t')) out.add(`${mutated.slice(0, -1)}d`);
        }
      }
    }
  }

  // Collapse doubled trailing consonant (e.g. "länn" -> "län", "minutt" -> "minut")
  if (/(.)\1$/.test(s)) {
    out.add(s.slice(0, -1));
  }

  return Array.from(out);
}

/**
 * Generates smart fallback lemma candidates when an exact lookup fails
 * (handles irregular plurals, umlaut/diphthong shifts, verb conjugations, and adjective endings).
 */
export function generateLemmaCandidates(raw: string): string[] {
  const cleaned = cleanSingleTerm(raw).toLowerCase();
  if (!cleaned) return [];

  const set = new Set<string>();
  const add = (candidate: string) => {
    const c = candidate.trim().toLowerCase();
    // Allow 1-letter Luxembourgish words (e.g. "a" = and, "e" = a/one)!
    if (c.length >= 1) set.add(c);
  };

  // 0. Short Eifeler-Regel single-letter words
  if (cleaned === 'a') {
    add('an');
    add('a');
  } else if (cleaned === 'e') {
    add('een');
    add('en');
    add('e');
  } else if (cleaned === 'd') {
    add('d');
    add('déi');
    add('den');
  }

  // 1. Direct curated mapping first (highest priority!)
  const mapped = LOD_LEMMA_MAP[cleaned];
  if (mapped) add(mapped);
  add(cleaned);

  // 2. Verb imperatives / conjugations (-st, -t) -> infinitive -en
  if (cleaned.length > 3 && cleaned.endsWith('st')) {
    const stem = cleaned.slice(0, -2);
    add(`${stem}en`);
    add(stem);
  } else if (cleaned.length > 3 && cleaned.endsWith('t')) {
    const stem = cleaned.slice(0, -1);
    add(`${stem}en`);
    add(`${stem}n`);
    if (stem.endsWith('f')) add(`${stem.slice(0, -1)}wen`); // schreift -> schreiwen
    if (stem.endsWith('s')) add(`${stem.slice(0, -1)}sen`);
    add(stem);
  }

  // 3. Plural nouns & inflected adjectives (-er, -en, -ere, -e, -n, -s)
  const stemsToMutate: string[] = [cleaned];
  if (cleaned.length > 4 && cleaned.endsWith('ere')) {
    const stem = cleaned.slice(0, -3);
    add(stem);
    stemsToMutate.push(stem);
  }
  if (cleaned.length > 4 && cleaned.endsWith('er')) {
    const stem = cleaned.slice(0, -2);
    add(stem);
    add(`${stem}e`);
    stemsToMutate.push(stem);
  }
  if (cleaned.length > 4 && cleaned.endsWith('en')) {
    const stem = cleaned.slice(0, -2);
    add(stem);
    add(`${stem}e`);
    stemsToMutate.push(stem);
  }
  if (cleaned.length > 3 && cleaned.endsWith('e')) {
    const stem = cleaned.slice(0, -1);
    add(stem);
    stemsToMutate.push(stem);
  }
  if (cleaned.length > 3 && cleaned.endsWith('n')) {
    const stem = cleaned.slice(0, -1);
    add(stem);
    stemsToMutate.push(stem);
  }
  if (cleaned.length > 3 && cleaned.endsWith('s')) {
    const stem = cleaned.slice(0, -1);
    add(stem);
    stemsToMutate.push(stem);
  }

  // 4. Reverse umlaut / diphthong mutations on stripped stems (e.g. wierd -> wuert)
  for (const stem of stemsToMutate) {
    for (const mutated of reverseStemMutations(stem)) {
      add(mutated);
    }
  }

  return Array.from(set);
}

/**
 * Builds the exact official LOD.lu article URL format:
 *   https://lod.lu/artikel/{LOD_ID}?lemma={encodeURIComponent(lemma)}
 * Example:
 *   getLodUrl('Entschëllegt') -> "https://lod.lu/artikel/ENTSCHELLEGEN1?lemma=entsch%C3%ABllegen"
 *   getLodUrl('Wierder')      -> "https://lod.lu/artikel/WUERT1?lemma=wuert"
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
 * - ALWAYS reads EVERY word/variant (no 3-word or 4-term limit).
 * - If it contains `/` (e.g. "Bus / Tram / Zuch", "jo / neen"), split on `/` and keep every part.
 * - Otherwise split on whitespace and return every word sequentially (e.g. "Wéi geet et?" -> ["Wéi", "geet", "et"]).
 */
export function splitTermsForLod(rawText: string): string[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (trimmed.includes('/')) {
    return trimmed
      .split('/')
      .flatMap((part) =>
        part
          .replace(/^(d’|d')\s*/i, '')
          .replace(/^(den|de|eng|een|e)\s+/i, '')
          .split(/\s+/)
          .map((w) => cleanSingleTerm(w))
          .filter((w) => w.length > 0)
      );
  }

  return trimmed
    .split(/\s+/)
    .map((w) => cleanSingleTerm(w))
    .filter((w) => w.length > 0);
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

    const loadTimer = setTimeout(() => finish(false), 4500);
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

export async function queryLodApiIds(lemma: string): Promise<string[]> {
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

    const exactIds: string[] = [];
    const otherIds: string[] = [];
    const targetLower = lemma.toLowerCase();

    for (const item of items.slice(0, 6)) {
      const rec = item as Record<string, unknown>;
      const id =
        typeof rec.id === 'string'
          ? rec.id
          : typeof rec.lod_id === 'string'
            ? rec.lod_id
            : typeof rec.slug === 'string'
              ? rec.slug
              : null;
      if (!id) continue;
      const itemWord =
        typeof rec.word === 'string'
          ? rec.word
          : typeof rec.lemma === 'string'
            ? rec.lemma
            : '';
      if (itemWord.toLowerCase() === targetLower) {
        exactIds.push(id.toUpperCase());
      } else {
        otherIds.push(id.toUpperCase());
      }
    }

    const ordered = [...exactIds, ...otherIds].slice(0, 4);
    if (ordered[0]) {
      lodIdCache.set(targetLower, ordered[0]);
    }
    return ordered;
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

  // 1) Query LOD API with top candidate lemmas (exact match preferred)
  for (const lemma of lemmaCandidates.slice(0, 4)) {
    const apiIds = await queryLodApiIds(lemma);
    for (const id of apiIds) {
      const lower = id.toLowerCase();
      urls.push(`https://lod.lu/uploads/AAC/${lower}.m4a`);
      urls.push(`https://lod.lu/uploads/OGG/${lower}.ogg`);
    }
    if (apiIds.length > 0) break;
  }

  // 2) Official LOD open-data lemma audio paths using candidate slugs & homonym indices (1, 2, 3)
  for (const lemma of lemmaCandidates.slice(0, 5)) {
    const slug = toLodSlug(lemma);
    if (!slug) continue;
    urls.push(`https://lod.lu/uploads/AAC/${slug}1.m4a`);
    urls.push(`https://lod.lu/uploads/AAC/${slug}2.m4a`);
    urls.push(`https://lod.lu/uploads/AAC/${slug}3.m4a`);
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
        const verifiedId = extractLodIdFromAudioUrl(url);
        if (verifiedId) {
          setCachedLodArticleId(term, verifiedId);
        }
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
      // Do NOT permanently cache null so transient timeouts/blips can retry on next click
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
