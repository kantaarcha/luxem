import type { VocabItem } from '../types';
import { cleanSingleTerm, resolveLemma } from './tts';

export interface VocabSuggestion {
  lu?: string;
  article?: string;
  gender?: VocabItem['gender'];
  pos?: VocabItem['pos'];
  ipa?: string;
  en?: string;
  exampleLu?: string;
  exampleEn?: string;
  source: 'lod-api' | 'builtin-dict' | 'smart-estimate';
  note: string;
}

/**
 * Normalizes a Luxembourgish term for duplicate checking:
 * ignores case, leading articles (d’, d', de, den, eng, een, e), and punctuation.
 */
export function normalizeForDuplicateCheck(raw: string): string {
  return cleanSingleTerm(raw)
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks if a Luxembourgish word already exists in the user's vocabulary list.
 * Matches single words, stripped articles, and slash-separated variants.
 */
export function findDuplicateVocab(
  inputLu: string,
  existingVocab: VocabItem[]
): VocabItem | null {
  const target = normalizeForDuplicateCheck(inputLu);
  const targetLemma = resolveLemma(inputLu);
  if (!target) return null;

  for (const item of existingVocab) {
    const itemNorm = normalizeForDuplicateCheck(item.lu);
    const itemLemma = resolveLemma(item.lu);
    if (itemNorm === target || (targetLemma && itemLemma === targetLemma)) {
      return item;
    }

    if (item.lu.includes('/')) {
      const parts = item.lu.split('/').map((p) => normalizeForDuplicateCheck(p));
      const partLemmas = item.lu.split('/').map((p) => resolveLemma(p));
      if (parts.includes(target) || (targetLemma && partLemmas.includes(targetLemma))) {
        return item;
      }
    }
  }
  return null;
}

/**
 * Curated offline A1 reference dictionary aligned with LOD.lu IPA & concise English meanings.
 * Used as a reliable instant source when LOD.lu API is unreachable or blocked by CORS.
 */
const A1_BUILTIN_REF: Record<
  string,
  Omit<VocabSuggestion, 'source' | 'note'>
> = {
  buch: { lu: 'Buch', article: 'd’', gender: 'n', pos: 'noun', ipa: '/buːx/', en: 'book' },
  wuert: { lu: 'Wuert', article: 'd’', gender: 'n', pos: 'noun', ipa: '/vuɐt/', en: 'word (pl. Wierder)' },
  auto: { lu: 'Auto', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈɑʊto/', en: 'car' },
  haus: { lu: 'Haus', article: 'd’', gender: 'n', pos: 'noun', ipa: '/hɑʊs/', en: 'house' },
  stad: { lu: 'Stad', article: 'd’', gender: 'f', pos: 'noun', ipa: '/ʃtaːt/', en: 'city / town' },
  schoul: { lu: 'Schoul', article: 'd’', gender: 'f', pos: 'noun', ipa: '/ʃuːl/', en: 'school' },
  frënd: { lu: 'Frënd', article: 'de', gender: 'm', pos: 'noun', ipa: '/fʀənt/', en: 'friend (m)' },
  frëndin: { lu: 'Frëndin', article: 'd’', gender: 'f', pos: 'noun', ipa: '/ˈfʀəndin/', en: 'friend (f)' },
  zäit: { lu: 'Zäit', article: 'd’', gender: 'f', pos: 'noun', ipa: '/tsɑɪt/', en: 'time' },
  kand: { lu: 'Kand', article: 'd’', gender: 'n', pos: 'noun', ipa: '/kant/', en: 'child' },
  kanner: { lu: 'Kanner', article: 'd’', gender: 'pl', pos: 'noun', ipa: '/ˈkanɐ/', en: 'children' },
  mann: { lu: 'Mann', article: 'de', gender: 'm', pos: 'noun', ipa: '/man/', en: 'man / husband' },
  fra: { lu: 'Fra', article: 'd’', gender: 'f', pos: 'noun', ipa: '/fʀaː/', en: 'woman / wife' },
  léieren: { lu: 'léieren', pos: 'verb', ipa: '/ˈleːɪɐən/', en: 'to learn / to study' },
  liesen: { lu: 'liesen', pos: 'verb', ipa: '/ˈliːzən/', en: 'to read' },
  schreiwen: { lu: 'schreiwen', pos: 'verb', ipa: '/ˈʃʀɑɪvən/', en: 'to write' },
  kachen: { lu: 'kachen', pos: 'verb', ipa: '/ˈkaxən/', en: 'to cook' },
  lafen: { lu: 'lafen', pos: 'verb', ipa: '/ˈlaːfən/', en: 'to run / to walk' },
  kafen: { lu: 'kafen', pos: 'verb', ipa: '/ˈkaːfən/', en: 'to buy' },
  verstoen: { lu: 'verstoen', pos: 'verb', ipa: '/fɛɐˈʃtoːən/', en: 'to understand' },
  froen: { lu: 'froen', pos: 'verb', ipa: '/ˈfʀoːən/', en: 'to ask' },
  äntweren: { lu: 'äntweren', pos: 'verb', ipa: '/ˈɛntvɐən/', en: 'to answer' },
  gutt: { lu: 'gutt', pos: 'adj', ipa: '/ɡut/', en: 'good / well' },
  frou: { lu: 'frou', pos: 'adj', ipa: '/fʀuː/', en: 'happy / glad' },
  grouss: { lu: 'grouss', pos: 'adj', ipa: '/ɡʀuːs/', en: 'big / tall' },
  kleng: { lu: 'kleng', pos: 'adj', ipa: '/klæŋ/', en: 'small / short' },
  schéin: { lu: 'schéin', pos: 'adj', ipa: '/ʃeɪn/', en: 'beautiful / nice' },
  séier: { lu: 'séier', pos: 'adj', ipa: '/ˈzeːɪɐ/', en: 'fast / quickly' },
  lues: { lu: 'lues', pos: 'adj', ipa: '/luːəs/', en: 'slow / quietly' },
  nei: { lu: 'nei', pos: 'adj', ipa: '/nɑɪ/', en: 'new' },
  al: { lu: 'al', pos: 'adj', ipa: '/aːl/', en: 'old' },
  deier: { lu: 'deier', pos: 'adj', ipa: '/ˈdɑɪɐ/', en: 'expensive' },
  bëlleg: { lu: 'bëlleg', pos: 'adj', ipa: '/ˈbələɕ/', en: 'cheap' },
  apel: { lu: 'Apel', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈaːpəl/', en: 'apple' },
  téi: { lu: 'Téi', article: 'den', gender: 'm', pos: 'noun', ipa: '/teɪ/', en: 'tea' },
  béier: { lu: 'Béier', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈbeːɪɐ/', en: 'beer' },
  wäin: { lu: 'Wäin', article: 'de', gender: 'm', pos: 'noun', ipa: '/vɑɪn/', en: 'wine' },
  zopp: { lu: 'Zopp', article: 'd’', gender: 'f', pos: 'noun', ipa: '/tsop/', en: 'soup' },
  zalot: { lu: 'Zalot', article: 'd’', gender: 'f', pos: 'noun', ipa: '/tsaˈloːt/', en: 'salad' },
  geld: { lu: 'Geld', article: 'd’', gender: 'n', pos: 'noun', ipa: '/ɡɛlt/', en: 'money' },
  buttek: { lu: 'Buttek', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈbutək/', en: 'shop / store' },
  dokter: { lu: 'Dokter', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈdoktɐ/', en: 'doctor' },
  hotel: { lu: 'Hotel', article: 'den', gender: 'm', pos: 'noun', ipa: '/hoˈtɛl/', en: 'hotel' },
  restaurant: { lu: 'Restaurant', article: 'de', gender: 'm', pos: 'noun', ipa: '/ʀɛstoˈʀɑ̃ː/', en: 'restaurant' },
  fliger: { lu: 'Fliger', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈfliːɡɐ/', en: 'airplane' },
  zëmmer: { lu: 'Zëmmer', article: 'd’', gender: 'n', pos: 'noun', ipa: '/ˈtsəmɐ/', en: 'room' },
  buedzëmmer: { lu: 'Buedzëmmer', article: 'd’', gender: 'n', pos: 'noun', ipa: '/ˈbuːətˌtsəmɐ/', en: 'bathroom' },
  schlofzëmmer: { lu: 'Schlofzëmmer', article: 'd’', gender: 'n', pos: 'noun', ipa: '/ˈʃloːfˌtsəmɐ/', en: 'bedroom' },
  lëtzebuerg: { lu: 'Lëtzebuerg', pos: 'noun', ipa: '/ˈlətsəbuɐɕ/', en: 'Luxembourg' },
  lëtzebuergesch: { lu: 'Lëtzebuergesch', pos: 'noun', ipa: '/ˈlətsəbuɐɡəʃ/', en: 'Luxembourgish (language)' },
  méindeg: { lu: 'Méindeg', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈmeɪndəɕ/', en: 'Monday' },
  dënschdeg: { lu: 'Dënschdeg', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈdənʃdəɕ/', en: 'Tuesday' },
  mëttwoch: { lu: 'Mëttwoch', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈmətvox/', en: 'Wednesday' },
  donneschdeg: { lu: 'Donneschdeg', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈdonəʃdəɕ/', en: 'Thursday' },
  freideg: { lu: 'Freideg', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈfʀɑɪdəɕ/', en: 'Friday' },
  samschdeg: { lu: 'Samschdeg', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈzamʃdəɕ/', en: 'Saturday' },
  sonndeg: { lu: 'Sonndeg', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈzondəɕ/', en: 'Sunday' },
  een: { lu: 'een', pos: 'number', ipa: '/eːn/', en: 'one' },
  zwee: { lu: 'zwee', pos: 'number', ipa: '/tsveː/', en: 'two' },
  dräi: { lu: 'dräi', pos: 'number', ipa: '/dʀɑɪ/', en: 'three' },
  véier: { lu: 'véier', pos: 'number', ipa: '/ˈfeːɪɐ/', en: 'four' },
  fënnef: { lu: 'fënnef', pos: 'number', ipa: '/ˈfənəf/', en: 'five' },
  sechs: { lu: 'sechs', pos: 'number', ipa: '/zɛks/', en: 'six' },
  siwen: { lu: 'siwen', pos: 'number', ipa: '/ˈziːvən/', en: 'seven' },
  aacht: { lu: 'aacht', pos: 'number', ipa: '/aːxt/', en: 'eight' },
  néng: { lu: 'néng', pos: 'number', ipa: '/neŋ/', en: 'nine' },
  zéng: { lu: 'zéng', pos: 'number', ipa: '/tseŋ/', en: 'ten' },
};

/**
 * Rule-based Luxembourgish IPA estimator aligned with LOD.lu conventions.
 */
export function estimateLuxembourgishIpa(raw: string): string {
  const cleaned = cleanSingleTerm(raw.split('/')[0] ?? raw).toLowerCase();
  if (!cleaned) return '';

  let s = cleaned;
  const rules: Array<[RegExp, string]> = [
    [/éier/g, 'eːɪɐ'],
    [/iéier/g, 'iːɐ'],
    [/éi/g, 'eɪ'],
    [/äi/g, 'ɑɪ'],
    [/ei/g, 'ɑɪ'],
    [/au/g, 'ɑʊ'],
    [/ou/g, 'uː'],
    [/eu/g, 'ɔɪ'],
    [/ie/g, 'iː'],
    [/sch/g, 'ʃ'],
    [/sp(?=[aeiouäëéöü])/g, 'ʃp'],
    [/st(?=[aeiouäëéöü])/g, 'ʃt'],
    [/ng/g, 'ŋ'],
    [/ch(?=[eëéäi])/g, 'ɕ'],
    [/ch/g, 'x'],
    [/ck/g, 'k'],
    [/tz/g, 'ts'],
    [/ss/g, 's'],
    [/er$/g, 'ɐ'],
    [/eg$/g, 'əɕ'],
    [/ë/g, 'ə'],
    [/é/g, 'eː'],
    [/ä/g, 'ɛ'],
    [/ö/g, 'ø'],
    [/ü/g, 'y'],
    [/z/g, 'ts'],
    [/w/g, 'v'],
    [/v/g, 'f'],
    [/r/g, 'ʀ'],
    [/^s(?=[aeiouäëéöü])/g, 'z'],
  ];

  for (const [pattern, replacement] of rules) {
    s = s.replace(pattern, replacement);
  }

  return `/${s}/`;
}

function analyzeWordHeuristics(raw: string): Omit<VocabSuggestion, 'source' | 'note'> {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);

  let article: string | undefined;
  let gender: VocabItem['gender'] | undefined;
  let pos: VocabItem['pos'] = 'other';
  let coreWord = trimmed;

  if (/^den\s+/i.test(trimmed)) {
    article = 'den';
    gender = 'm';
    pos = 'noun';
    coreWord = trimmed.replace(/^den\s+/i, '');
  } else if (/^de\s+/i.test(trimmed)) {
    article = 'de';
    gender = 'm';
    pos = 'noun';
    coreWord = trimmed.replace(/^de\s+/i, '');
  } else if (/^eng\s+/i.test(trimmed)) {
    article = 'eng';
    gender = 'f';
    pos = 'noun';
    coreWord = trimmed.replace(/^eng\s+/i, '');
  } else if (/^(d’|d')\s*/i.test(trimmed)) {
    article = 'd’';
    pos = 'noun';
    coreWord = trimmed.replace(/^(d’|d')\s*/i, '');
  }

  if (pos === 'other' && words.length > 1 && !trimmed.includes('/')) {
    pos = 'phrase';
  } else if (pos === 'other') {
    const first = coreWord.split('/')[0]?.trim() ?? coreWord;
    const isCapitalized =
      first.length > 0 &&
      first[0] === first[0].toUpperCase() &&
      first[0] !== first[0].toLowerCase();

    if (isCapitalized) {
      pos = 'noun';
      if (/(ung|heet|keet|schaf|sprooch|atioun|éit)$/i.test(first)) {
        gender = 'f';
        article = article ?? 'd’';
      } else if (/(chen|lein|ment)$/i.test(first)) {
        gender = 'n';
        article = article ?? 'd’';
      }
    } else if (/(éieren|enen|elen|eren|en)$/i.test(lower) && lower.length > 3) {
      pos = 'verb';
    } else if (/(eg|ech|esch|lech|bar|voll|los)$/i.test(lower) && lower.length > 3) {
      pos = 'adj';
    } else if (/^(een|zwee|dräi|véier|fënnef|sechs|siwen|aacht|néng|zéng)$/i.test(lower)) {
      pos = 'number';
    }
  }

  return {
    lu: coreWord,
    article,
    gender,
    pos,
    ipa: estimateLuxembourgishIpa(coreWord),
  };
}

function mapLodPos(rawPos: string | undefined): {
  pos?: VocabItem['pos'];
  gender?: VocabItem['gender'];
  article?: string;
} {
  if (!rawPos) return {};
  const p = rawPos.toLowerCase();
  if (p.includes('verb')) return { pos: 'verb' };
  if (p.includes('adj')) return { pos: 'adj' };
  if (p.includes('subst') || p.includes('noun') || p.includes('nom')) {
    if (p.includes('fem') || p.includes('weibl') || /\bf\b/.test(p)) {
      return { pos: 'noun', gender: 'f', article: 'd’' };
    }
    if (p.includes('neut') || p.includes('sächl') || /\bn\b/.test(p)) {
      return { pos: 'noun', gender: 'n', article: 'd’' };
    }
    if (p.includes('mask') || p.includes('masc') || p.includes('männl') || /\bm\b/.test(p)) {
      return { pos: 'noun', gender: 'm', article: 'de' };
    }
    return { pos: 'noun' };
  }
  return {};
}

function extractString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return undefined;
}

/**
 * Extracts English meaning(s) from flexible LOD.lu Public API response shapes.
 */
function extractLodEnglishMeaning(entry: Record<string, unknown>): string | undefined {
  const direct =
    extractString(entry.translation) ||
    extractString(entry.english) ||
    extractString(entry.en);
  if (direct) return direct;

  // Nested `translations: { en: ... }`
  const translations = entry.translations as Record<string, unknown> | undefined;
  if (translations) {
    if (typeof translations.en === 'string' && translations.en.trim()) {
      return translations.en.trim();
    }
    if (Array.isArray(translations.en)) {
      const joined = translations.en
        .map((t) => (typeof t === 'string' ? t : extractString((t as Record<string, unknown>)?.text)))
        .filter(Boolean)
        .slice(0, 3)
        .join(', ');
      if (joined) return joined;
    }
  }

  // Array `meanings` or `senses`
  const meanings = (entry.meanings ?? entry.senses) as unknown[] | undefined;
  if (Array.isArray(meanings)) {
    const collected: string[] = [];
    for (const m of meanings.slice(0, 2)) {
      const rec = m as Record<string, unknown>;
      const t =
        extractString(rec.en) ||
        extractString(rec.english) ||
        extractString(rec.translation) ||
        extractString(rec.definition);
      if (t) collected.push(t);
    }
    if (collected.length > 0) return collected.join('; ');
  }

  return undefined;
}

function extractLodIpa(entry: Record<string, unknown>): string | undefined {
  const raw =
    extractString(entry.ipa) ||
    extractString(entry.phonetic) ||
    extractString(entry.pronunciation) ||
    extractString(entry.transcription);
  if (!raw) return undefined;
  return raw.startsWith('/') ? raw : `/${raw}/`;
}

function extractLodExample(entry: Record<string, unknown>): {
  exampleLu?: string;
  exampleEn?: string;
} {
  const examples = entry.examples as unknown[] | undefined;
  if (Array.isArray(examples) && examples.length > 0) {
    const first = examples[0] as Record<string, unknown>;
    return {
      exampleLu: extractString(first.lb) || extractString(first.text) || extractString(first.lu),
      exampleEn: extractString(first.en) || extractString(first.translation),
    };
  }
  return {};
}

/**
 * Enriches a vocabulary word using:
 * 1) Official LOD.lu Public API (IPA, English meaning, POS, gender, example)
 * 2) Built-in A1 reference dictionary (accurate LOD-style IPA & English meaning)
 * 3) Smart offline Luxembourgish heuristic estimator
 */
export async function suggestVocabDetails(rawInput: string): Promise<VocabSuggestion> {
  const heuristics = analyzeWordHeuristics(rawInput);
  const lemma = resolveLemma(rawInput.split('/')[0] ?? rawInput);
  const builtin = lemma ? A1_BUILTIN_REF[lemma.toLowerCase()] : undefined;

  // 1) Try official LOD.lu Public API
  if (lemma && !lemma.includes(' ')) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(
        `https://lod.lu/api/en/search?query=${encodeURIComponent(lemma)}`,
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

        const first = items[0] as Record<string, unknown> | undefined;
        const entryId =
          extractString(first?.id) || extractString(first?.lod_id);

        if (entryId) {
          const detailCtrl = new AbortController();
          const detailTimer = setTimeout(() => detailCtrl.abort(), 3000);
          const detailRes = await fetch(
            `https://lod.lu/api/en/entry/${encodeURIComponent(entryId)}`,
            { signal: detailCtrl.signal }
          );
          clearTimeout(detailTimer);

          if (detailRes.ok) {
            const entry = (await detailRes.json()) as Record<string, unknown>;
            const rawPos =
              extractString(entry.partOfSpeech) ||
              extractString(entry.pos) ||
              extractString(entry.grammaticalCategory) ||
              extractString(entry.wordType) ||
              extractString(entry.gender);
            const mapped = mapLodPos(rawPos);
            const ipaFromApi = extractLodIpa(entry);
            const enFromApi = extractLodEnglishMeaning(entry);
            const ex = extractLodExample(entry);

            return {
              ...heuristics,
              ...builtin,
              pos: mapped.pos ?? builtin?.pos ?? heuristics.pos,
              gender: mapped.gender ?? builtin?.gender ?? heuristics.gender,
              article: mapped.article ?? builtin?.article ?? heuristics.article,
              ipa: ipaFromApi || builtin?.ipa || heuristics.ipa,
              en: enFromApi || builtin?.en,
              exampleLu: ex.exampleLu || builtin?.exampleLu,
              exampleEn: ex.exampleEn || builtin?.exampleEn,
              source: 'lod-api',
              note: enFromApi
                ? 'Filled directly from LOD.lu (IPA, meaning, POS & gender).'
                : 'Filled from LOD.lu API (please check the English meaning).',
            };
          }
        }
      }
    } catch {
      // Offline or CORS blocked — continue to built-in reference dictionary
    }
  }

  // 2) Built-in A1 reference dictionary (accurate LOD-aligned IPA & meaning)
  if (builtin) {
    return {
      ...heuristics,
      ...builtin,
      source: 'builtin-dict',
      note: 'Filled from built-in A1 LOD-aligned dictionary (IPA & English meaning).',
    };
  }

  // 3) Smart offline heuristic estimate
  return {
    ...heuristics,
    source: 'smart-estimate',
    note: 'Smart estimate (IPA, part of speech, gender). Click LOD to confirm official meaning & IPA.',
  };
}
