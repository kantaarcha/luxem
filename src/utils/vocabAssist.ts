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
  source: 'lod-api' | 'smart-estimate';
  note: string;
}

/**
 * Rule-based Luxembourgish grapheme-to-phoneme estimator.
 * Gives A1 learners a helpful starting IPA when LOD.lu API is unreachable.
 */
export function estimateLuxembourgishIpa(raw: string): string {
  const cleaned = cleanSingleTerm(raw.split('/')[0] ?? raw).toLowerCase();
  if (!cleaned) return '';

  let s = cleaned;
  // Multi-letter combinations first (longest match order)
  const rules: Array<[RegExp, string]> = [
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
    [/ch/g, 'ɕ'],
    [/ck/g, 'k'],
    [/tz/g, 'ts'],
    [/ss/g, 's'],
    [/ë/g, 'ə'],
    [/é/g, 'eː'],
    [/ä/g, 'ɛ'],
    [/ö/g, 'ø'],
    [/ü/g, 'y'],
    [/z/g, 'ts'],
    [/w/g, 'v'],
    [/v/g, 'f'],
    [/j/g, 'j'],
    [/r/g, 'ʀ'],
    [/^s(?=[aeiouäëéöü])/g, 'z'],
  ];

  for (const [pattern, replacement] of rules) {
    s = s.replace(pattern, replacement);
  }

  return `/${s}/`;
}

/**
 * Offline linguistic heuristic for Luxembourgish part-of-speech & gender hints.
 */
function analyzeWordHeuristics(raw: string): Omit<VocabSuggestion, 'source' | 'note'> {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);

  let article: string | undefined;
  let gender: VocabItem['gender'] | undefined;
  let pos: VocabItem['pos'] = 'other';
  let coreWord = trimmed;

  // Detect leading article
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

  // Classify multi-word phrases (if no article detected)
  if (pos === 'other' && words.length > 1 && !trimmed.includes('/')) {
    pos = 'phrase';
  } else if (pos === 'other') {
    const first = coreWord.split('/')[0]?.trim() ?? coreWord;
    const isCapitalized =
      first.length > 0 &&
      first[0] === first[0].toUpperCase() &&
      first[0] !== first[0].toLowerCase();

    if (isCapitalized) {
      // In Luxembourgish (like German), nouns are capitalized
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
    if (p.includes('fem') || p.includes('weibl') || p.includes(' f')) {
      return { pos: 'noun', gender: 'f', article: 'd’' };
    }
    if (p.includes('neut') || p.includes('sächl') || p.includes(' n')) {
      return { pos: 'noun', gender: 'n', article: 'd’' };
    }
    if (p.includes('mask') || p.includes('masc') || p.includes('männl') || p.includes(' m')) {
      return { pos: 'noun', gender: 'm', article: 'de' };
    }
    return { pos: 'noun' };
  }
  return {};
}

/**
 * Attempts to enrich a new vocabulary word using the official LOD.lu Public API,
 * falling back cleanly to smart offline Luxembourgish heuristics & IPA estimation.
 */
export async function suggestVocabDetails(rawInput: string): Promise<VocabSuggestion> {
  const heuristics = analyzeWordHeuristics(rawInput);
  const lemma = resolveLemma(rawInput.split('/')[0] ?? rawInput);

  if (lemma && !lemma.includes(' ')) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2800);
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
          typeof first?.id === 'string'
            ? first.id
            : typeof first?.lod_id === 'string'
              ? first.lod_id
              : null;

        if (entryId) {
          const detailCtrl = new AbortController();
          const detailTimer = setTimeout(() => detailCtrl.abort(), 2800);
          const detailRes = await fetch(
            `https://lod.lu/api/en/entry/${encodeURIComponent(entryId)}`,
            { signal: detailCtrl.signal }
          );
          clearTimeout(detailTimer);

          if (detailRes.ok) {
            const entry = (await detailRes.json()) as Record<string, unknown>;
            const rawPos =
              typeof entry.partOfSpeech === 'string'
                ? entry.partOfSpeech
                : typeof entry.pos === 'string'
                  ? entry.pos
                  : typeof entry.grammaticalCategory === 'string'
                    ? entry.grammaticalCategory
                    : typeof entry.wordType === 'string'
                      ? entry.wordType
                      : undefined;
            const mapped = mapLodPos(rawPos);
            const ipaFromApi =
              typeof entry.ipa === 'string'
                ? entry.ipa
                : typeof entry.pronunciation === 'string'
                  ? entry.pronunciation
                  : undefined;
            const enFromApi =
              typeof entry.translation === 'string'
                ? entry.translation
                : typeof entry.english === 'string'
                  ? entry.english
                  : undefined;

            return {
              ...heuristics,
              pos: mapped.pos ?? heuristics.pos,
              gender: mapped.gender ?? heuristics.gender,
              article: mapped.article ?? heuristics.article,
              ipa: ipaFromApi || heuristics.ipa,
              en: enFromApi,
              source: 'lod-api',
              note: 'Auto-filled from LOD.lu API — please double-check meaning & gender.',
            };
          }
        }
      }
    } catch {
      // Offline or CORS blocked — use smart heuristic estimate below
    }
  }

  return {
    ...heuristics,
    source: 'smart-estimate',
    note: 'Smart estimate (IPA, part of speech, gender) — verify with the LOD button if unsure.',
  };
}
