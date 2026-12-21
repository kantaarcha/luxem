import type { VocabItem } from '../types';
import { getLodUrl, resolveLemma, cleanSingleTerm } from './tts';
import {
  extractLodEnglishMeanings,
  extractLodExample,
  extractLodIpa,
  extractLodPosRaw,
  extractString,
  isProperNounToken,
} from './lodHelpers';
import { A1_BUILTIN_REF } from './vocabAssist';

export type TranslateDirection = 'lb-en' | 'en-lb';

export interface LodLookupResult {
  id: string;
  lu: string;
  article?: string;
  gender?: VocabItem['gender'];
  pos?: string;
  ipa?: string;
  en: string;
  exampleLu?: string;
  exampleEn?: string;
  source: 'lod-api' | 'local-lod-index' | 'proper-noun';
  lodUrl: string;
  idiomNote?: string;
}

export interface SentenceTranslationResult {
  text: string | null;
  googleUrl: string;
  error?: boolean;
}

export function getGoogleTranslateWebUrl(
  query: string,
  direction: TranslateDirection
): string {
  const sl = direction === 'lb-en' ? 'lb' : 'en';
  const tl = direction === 'lb-en' ? 'en' : 'lb';
  return `https://translate.google.com/?sl=${sl}&tl=${tl}&text=${encodeURIComponent(query)}&op=translate`;
}

/**
 * Fast full-sentence text translation via Google Translate (text only — NEVER TTS).
 */
export async function fetchGoogleSentenceTranslation(
  rawQuery: string,
  direction: TranslateDirection
): Promise<SentenceTranslationResult> {
  const q = rawQuery.trim();
  const googleUrl = getGoogleTranslateWebUrl(q, direction);
  if (!q) return { text: null, googleUrl };

  const sl = direction === 'lb-en' ? 'lb' : 'en';
  const tl = direction === 'lb-en' ? 'en' : 'lb';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { text: null, googleUrl, error: true };

    const data = (await res.json()) as unknown[];
    const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
    const translated = segments
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();

    if (!translated) return { text: null, googleUrl, error: true };
    return { text: translated, googleUrl };
  } catch {
    return { text: null, googleUrl, error: true };
  }
}

const LOD_IDIOMS: Array<{
  lu: string;
  en: string;
  ipa: string;
  exampleLu?: string;
  exampleEn?: string;
  idiomNote: string;
}> = [
  {
    lu: 'Wéi geet et?',
    en: 'How are you? (lit. How goes it?)',
    ipa: '/veɪ ɡeːt ət/',
    exampleLu: 'Et geet mer gutt, merci.',
    exampleEn: 'I am doing well, thank you.',
    idiomNote: 'Fixed idiom — do not translate word-for-word.',
  },
  {
    lu: 'Wann ech gelift',
    en: 'Please (lit. If it pleases me)',
    ipa: '/van əɕ ɡəˈlift/',
    exampleLu: 'E Kaffi, wann ech gelift.',
    exampleEn: 'A coffee, please.',
    idiomNote: 'Polite everyday formula.',
  },
  {
    lu: 'Keng Ursaach',
    en: "You're welcome / Don't mention it (lit. No cause)",
    ipa: '/kæŋ ˈuːɐzaːx/',
    idiomNote: 'Common polite reply to Merci.',
  },
  {
    lu: 'Et ass mer egal',
    en: "I don't mind / It's all the same to me",
    ipa: '/ət as mɐ eˈɡaːl/',
    idiomNote: 'Common spoken expression.',
  },
  {
    lu: 'Maach der keng Suergen',
    en: "Don't worry (lit. Don't make yourself worries)",
    ipa: '/maːx dɐ kæŋ ˈzuɐɡən/',
    idiomNote: 'Reflexive idiom with maachen.',
  },
  {
    lu: 'Bis muer',
    en: 'See you tomorrow',
    ipa: '/bis muɐ/',
    idiomNote: 'Standard farewell expression.',
  },
  {
    lu: 'Villmools merci',
    en: 'Thank you very much',
    ipa: '/ˈfilmɔːls ˈmɛɐsi/',
    idiomNote: 'Polite intensified thanks.',
  },
  {
    lu: 'Schéinen Dag nach',
    en: 'Have a nice day',
    ipa: '/ˈʃeɪnən daːx naːx/',
    idiomNote: 'Common greeting when leaving a shop or café.',
  },
  {
    lu: 'Prost / Gudden Appetit',
    en: 'Cheers / Enjoy your meal',
    ipa: '/pʀoːst / ˈɡudən apəˈtit/',
    idiomNote: 'Used at the table before drinking or eating.',
  },
  {
    lu: 'Ech hunn Honger / Duuscht',
    en: 'I am hungry / thirsty (lit. I have hunger / thirst)',
    ipa: '/əɕ hun ˈhoŋɐ / duːʃt/',
    idiomNote: 'Uses hunn (to have), not sinn (to be).',
  },
  {
    lu: 'Et deet mer leed',
    en: "I'm sorry (apology)",
    ipa: '/ət deːt mɐ leːt/',
    idiomNote: 'Use for apologizing; use Entschëllegt to get attention.',
  },
];

/**
 * Looks up Luxembourgish ↔ English via LOD.lu API (deep extraction),
 * built-in A1 dictionary (`Fro`, `Kapitel`, `Cours`, etc.), curated idioms,
 * and skips proper nouns like `Alex`, `Paul`, or `Thailand`.
 */
export async function lookupLodDictionary(
  rawQuery: string,
  direction: TranslateDirection,
  localVocab: VocabItem[]
): Promise<LodLookupResult[]> {
  const q = rawQuery.trim();
  if (!q) return [];

  // Skip LOD lookup for proper nouns (names/places)
  if (isProperNounToken(q)) {
    return [
      {
        id: `proper-${q.toLowerCase()}`,
        lu: q,
        pos: 'proper noun',
        en: `${q} (name / place — not translated)`,
        source: 'proper-noun',
        lodUrl: getLodUrl(q),
      },
    ];
  }

  const qLower = q.toLowerCase();
  const qCleaned = cleanSingleTerm(q).toLowerCase();
  const qLemma = direction === 'lb-en' ? resolveLemma(q) : qLower;

  const results: LodLookupResult[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (item: LodLookupResult) => {
    const key = `${item.lu.toLowerCase()}::${item.en.toLowerCase()}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    results.push(item);
  };

  // 1) Try official LOD.lu Public API with deep English meaning extraction
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const endpoint =
      direction === 'lb-en'
        ? `https://lod.lu/api/en/search?query=${encodeURIComponent(qLemma || q)}`
        : `https://lod.lu/api/en/translations?query=${encodeURIComponent(q)}`;

    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const rawItems: unknown[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data?.entries)
            ? data.entries
            : [];

      const topItems = rawItems.slice(0, 6);
      for (const raw of topItems) {
        const rec = raw as Record<string, unknown>;
        const id = extractString(rec.id) || extractString(rec.lod_id);
        let word =
          extractString(rec.word) ||
          extractString(rec.lemma) ||
          extractString(rec.lu) ||
          extractString(rec.lb);
        let en = extractLodEnglishMeanings(rec);
        let ipa = extractLodIpa(rec);
        let pos = extractLodPosRaw(rec);
        let example = extractLodExample(rec);

        if (id && (!en || !word || !ipa)) {
          try {
            const dCtrl = new AbortController();
            const dTimer = setTimeout(() => dCtrl.abort(), 2500);
            const dRes = await fetch(
              `https://lod.lu/api/en/entry/${encodeURIComponent(id)}`,
              { signal: dCtrl.signal }
            );
            clearTimeout(dTimer);
            if (dRes.ok) {
              const entry = (await dRes.json()) as Record<string, unknown>;
              word = word || extractString(entry.lemma) || extractString(entry.word);
              en = en || extractLodEnglishMeanings(entry);
              ipa = ipa || extractLodIpa(entry);
              pos = pos || extractLodPosRaw(entry);
              if (!example.exampleLu) example = extractLodExample(entry);
            }
          } catch {
            // keep partial entry
          }
        }

        // Cross-check built-in dictionary if API omitted EN meaning for a common A1 word
        const builtinFallback = word ? A1_BUILTIN_REF[resolveLemma(word)] : undefined;
        const resolvedEn = en || builtinFallback?.en;

        if (word && (resolvedEn || id)) {
          pushUnique({
            id: `lod-api-${id || word}`,
            lu: word,
            pos: pos || builtinFallback?.pos,
            ipa: ipa || builtinFallback?.ipa,
            en: resolvedEn || 'See LOD.lu entry for full definition',
            exampleLu: example.exampleLu || builtinFallback?.exampleLu,
            exampleEn: example.exampleEn || builtinFallback?.exampleEn,
            source: 'lod-api',
            lodUrl: getLodUrl(word, id),
          });
        }
      }
    }
  } catch {
    // Offline or CORS blocked — continue smoothly with local LOD-aligned indexes
  }

  // 2) Built-in LOD-aligned A1 dictionary (catches Fro, Kapitel, Cours, Lëtzebuergesch, etc.)
  for (const [key, entry] of Object.entries(A1_BUILTIN_REF)) {
    const luStr = (entry.lu ?? key).toLowerCase();
    const enStr = (entry.en ?? '').toLowerCase();
    const matched =
      direction === 'lb-en'
        ? key === qLemma || key === qCleaned || luStr === qLower || luStr.includes(qCleaned)
        : enStr.includes(qLower);

    if (matched && entry.en) {
      pushUnique({
        id: `builtin-${key}`,
        lu: entry.lu ?? key,
        article: entry.article,
        gender: entry.gender,
        pos: entry.pos,
        ipa: entry.ipa,
        en: entry.en,
        exampleLu: entry.exampleLu,
        exampleEn: entry.exampleEn,
        source: 'local-lod-index',
        lodUrl: getLodUrl(entry.lu ?? key),
      });
    }
  }

  // 3) Curated idioms & expressions
  for (const idiom of LOD_IDIOMS) {
    const match =
      direction === 'lb-en'
        ? idiom.lu.toLowerCase().includes(qLower) ||
          (qCleaned && idiom.lu.toLowerCase().includes(qCleaned))
        : idiom.en.toLowerCase().includes(qLower);

    if (match) {
      pushUnique({
        id: `idiom-${idiom.lu}`,
        lu: idiom.lu,
        pos: 'idiom',
        ipa: idiom.ipa,
        en: idiom.en,
        exampleLu: idiom.exampleLu,
        exampleEn: idiom.exampleEn,
        source: 'local-lod-index',
        lodUrl: getLodUrl(idiom.lu),
        idiomNote: idiom.idiomNote,
      });
    }
  }

  // 4) Local A1 vocabulary + commands + custom words (supports lemma matching like Wierder -> Wuert)
  for (const item of localVocab) {
    const luLower = item.lu.toLowerCase();
    const luLemma = resolveLemma(item.lu);
    const enLower = item.en.toLowerCase();

    const matched =
      direction === 'lb-en'
        ? luLower.includes(qLower) ||
          (qCleaned && luLower.includes(qCleaned)) ||
          (qLemma && luLemma === qLemma) ||
          (qLemma && luLemma.includes(qLemma))
        : enLower.includes(qLower) ||
          (item.exampleEn?.toLowerCase().includes(qLower) ?? false);

    if (matched) {
      pushUnique({
        id: `local-${item.id}`,
        lu: item.lu,
        article: item.article,
        gender: item.gender,
        pos: item.pos,
        ipa: item.ipa,
        en: item.en,
        exampleLu: item.exampleLu,
        exampleEn: item.exampleEn,
        source: 'local-lod-index',
        lodUrl: getLodUrl(item.lu),
      });
    }
  }

  return results;
}
