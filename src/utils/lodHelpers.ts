// Shared proper-noun detector and LOD.lu deep JSON extractor
// Used by both `vocabAssist.ts` and `lodTranslate.ts` so nothing is duplicated or missed.

export const COMMON_PROPER_NOUNS = new Set([
  // First names common in Schwätzt Dir Lëtzebuergesch? A1
  'alex', 'anna', 'paul', 'marc', 'luc', 'tom', 'max', 'peter', 'petra',
  'maria', 'marie', 'laura', 'lisa', 'emma', 'sophie', 'julie', 'sarah',
  'claire', 'anne', 'charel', 'pit', 'pol', 'jean', 'pierre', 'claude',
  'frank', 'jeff', 'ben', 'sam', 'david', 'daniel', 'michael', 'thomas',
  'somchai', 'nina', 'lena', 'sara', 'mia', 'noah', 'lucas', 'leo',
  'lorang', 'schmidt', 'müller', 'weber', 'hoffmann', 'schmitz', 'klein',
  // Countries & cities commonly mentioned in A1
  'thailand', 'luxembourg', 'lëtzebuerg', 'esch', 'diddeleng', 'differdange',
  'germany', 'däitschland', 'france', 'frankräich', 'belgium', 'belsch',
  'italy', 'italien', 'spain', 'spuenien', 'portugal', 'england', 'uk', 'usa',
  'japan', 'china', 'korea', 'paris', 'berlin', 'london', 'brussels', 'bréissel',
  'bangkok', 'europe', 'europa',
]);

/**
 * Detects whether a token is likely a proper noun (person name, city, country)
 * so we do NOT waste LOD.lu lookups on names like "Alex", "Paul", or "Thailand".
 */
export function isProperNounToken(
  rawWord: string,
  indexInSentence = 0,
  totalWords = 1
): boolean {
  const cleaned = rawWord
    .replace(/^(d’|d')\s*/i, '')
    .replace(/[.?!,;:'"()]+/g, '')
    .trim();
  if (!cleaned) return false;

  const lower = cleaned.toLowerCase();
  if (COMMON_PROPER_NOUNS.has(lower)) return true;

  // Inside a multi-word sentence (not word 0), if a word starts with a capital letter
  // and is NOT a typical German/Luxembourgish noun suffix — only mark known proper nouns above
  // to avoid falsely skipping real Luxembourgish nouns like "Kaffi", "Gare", "Stad", "Fro".
  if (totalWords === 1 && /^[A-Z][a-z]+$/.test(cleaned) && COMMON_PROPER_NOUNS.has(lower)) {
    return true;
  }

  // Detect capitalized words following "heeschen" / "aus" / "zu" / "vum" patterns is handled
  // at phrase level by callers if desired; keep token check conservative & accurate.
  void indexInSentence;
  return false;
}

export function extractString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return undefined;
}

/**
 * Deeply collects English gloss strings from flexible LOD.lu API JSON structures.
 * Handles direct fields, nested `translations.en`, `targetLanguages.en`, `meanings[]`,
 * `senses[]`, `microStructures`, `definitions[]`, etc.
 */
export function extractLodEnglishMeanings(entry: Record<string, unknown>): string | undefined {
  const found: string[] = [];
  const push = (val: unknown) => {
    const s = extractString(val);
    if (s && !found.some((x) => x.toLowerCase() === s.toLowerCase())) {
      found.push(s);
    }
  };

  // 1) Direct top-level properties
  push(entry.translation);
  push(entry.english);
  push(entry.en);
  push(entry.gloss);
  push(entry.definition);

  // 2) Helper to extract EN entries from a translation container
  const extractFromTranslations = (obj: unknown) => {
    if (!obj) return;
    if (typeof obj === 'string') {
      push(obj);
      return;
    }
    if (Array.isArray(obj)) {
      for (const item of obj) {
        if (typeof item === 'string') push(item);
        else if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          const lang = extractString(rec.lang ?? rec.language ?? rec.locale)?.toLowerCase();
          if (!lang || lang === 'en' || lang === 'eng') {
            push(rec.text ?? rec.value ?? rec.translation ?? rec.label ?? rec.word ?? rec.en);
          }
        }
      }
      return;
    }
    if (typeof obj === 'object') {
      const rec = obj as Record<string, unknown>;
      if (rec.en !== undefined) extractFromTranslations(rec.en);
      if (rec.EN !== undefined) extractFromTranslations(rec.EN);
      if (rec.english !== undefined) extractFromTranslations(rec.english);
    }
  };

  extractFromTranslations(entry.translations);
  extractFromTranslations(entry.targetLanguages);
  extractFromTranslations(entry.target_languages);

  // 3) Meanings / senses / definitions / microStructures arrays
  const arrayKeys = ['meanings', 'senses', 'definitions', 'microStructures', 'subEntries'];
  for (const key of arrayKeys) {
    const arr = entry[key];
    if (!Array.isArray(arr)) continue;
    for (const item of arr.slice(0, 4)) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      push(rec.en);
      push(rec.english);
      push(rec.translation);
      push(rec.definition);
      push(rec.gloss);
      extractFromTranslations(rec.translations);
      extractFromTranslations(rec.targetLanguages);
      // Recurse one level for `microStructures[].meanings` or `senses[].translations`
      if (Array.isArray(rec.meanings)) {
        for (const sub of rec.meanings.slice(0, 3)) {
          if (sub && typeof sub === 'object') {
            const sRec = sub as Record<string, unknown>;
            push(sRec.en);
            push(sRec.english);
            push(sRec.translation);
            extractFromTranslations(sRec.translations);
            extractFromTranslations(sRec.targetLanguages);
          }
        }
      }
      if (Array.isArray(rec.senses)) {
        for (const sub of rec.senses.slice(0, 3)) {
          if (sub && typeof sub === 'object') {
            const sRec = sub as Record<string, unknown>;
            push(sRec.en);
            push(sRec.translation);
            extractFromTranslations(sRec.translations);
          }
        }
      }
    }
  }

  if (found.length === 0) return undefined;
  return found.slice(0, 4).join(', ');
}

export function extractLodIpa(entry: Record<string, unknown>): string | undefined {
  const raw =
    extractString(entry.ipa) ||
    extractString(entry.phonetic) ||
    extractString(entry.pronunciation) ||
    extractString(entry.transcription) ||
    extractString(entry.audioIpa);
  if (!raw) return undefined;
  const cleaned = raw.replace(/^\[|\]$/g, '').replace(/^\/|\/$/g, '').trim();
  return cleaned ? `/${cleaned}/` : undefined;
}

export function extractLodPosRaw(entry: Record<string, unknown>): string | undefined {
  return (
    extractString(entry.partOfSpeech) ||
    extractString(entry.pos) ||
    extractString(entry.wordClass) ||
    extractString(entry.grammaticalCategory) ||
    extractString(entry.wordType) ||
    extractString(entry.category) ||
    extractString(entry.genus) ||
    extractString(entry.gender)
  );
}

export function extractLodExample(entry: Record<string, unknown>): {
  exampleLu?: string;
  exampleEn?: string;
} {
  const checkArray = (arr: unknown): { exampleLu?: string; exampleEn?: string } => {
    if (!Array.isArray(arr) || arr.length === 0) return {};
    const first = arr[0] as Record<string, unknown>;
    if (!first || typeof first !== 'object') return {};
    return {
      exampleLu: extractString(first.lb ?? first.lu ?? first.text ?? first.sentence),
      exampleEn: extractString(first.en ?? first.english ?? first.translation),
    };
  };

  const direct = checkArray(entry.examples);
  if (direct.exampleLu) return direct;

  // Check nested meanings/senses for examples
  for (const key of ['meanings', 'senses', 'microStructures']) {
    const arr = entry[key];
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (item && typeof item === 'object') {
        const ex = checkArray((item as Record<string, unknown>).examples);
        if (ex.exampleLu) return ex;
      }
    }
  }
  return {};
}
