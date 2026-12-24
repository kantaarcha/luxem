import React, { useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Search,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  BookOpen,
  Keyboard,
  Plus,
  History,
} from 'lucide-react';
import type { TranslationHistoryItem, VocabItem } from '../types';
import {
  fetchGoogleSentenceTranslation,
  getGoogleTranslateWebUrl,
  lookupLodDictionary,
  type LodLookupResult,
  type SentenceTranslationResult,
  type TranslateDirection,
} from '../utils/lodTranslate';
import { getLodUrl, splitTermsForLod } from '../utils/tts';
import { playSelect } from '../utils/sfx';
import { SpeakButton } from './SpeakButton';
import { AbbrHint } from './AbbrHint';
import { TranslationHistoryDrawer } from './TranslationHistoryDrawer';

interface TranslatorViewProps {
  allVocab: VocabItem[];
  history: TranslationHistoryItem[];
  onSaveHistory: (entry: Omit<TranslationHistoryItem, 'id' | 'createdAt'>) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
  onAddToVocab?: (prefill: Partial<VocabItem>) => void;
}

function mapPosForVocab(rawPos?: string): VocabItem['pos'] {
  if (!rawPos) return 'noun';
  const p = rawPos.toLowerCase();
  if (p.includes('verb')) return 'verb';
  if (p.includes('adj')) return 'adj';
  if (p.includes('idiom') || p.includes('phrase')) return 'phrase';
  if (p.includes('num')) return 'number';
  if (p.includes('noun') || p.includes('subst') || p.includes('nom')) return 'noun';
  return 'other';
}

const ACCENTS_LOWER = ['ä', 'ë', 'é', 'è', 'ê', 'à', 'â', 'ç', 'ô', 'ö', 'ü', '’'];
const ACCENTS_UPPER = ['Ä', 'Ë', 'É', 'È', 'Ê', 'À', 'Â', 'Ç', 'Ô', 'Ö', 'Ü'];

const QUICK_EXAMPLES_LB = [
  'Wierder',
  'Wéi geet et?',
  'Ech kommen aus Thailand',
  'Entschëllegt',
  'Keng Ursaach',
  'Lauschtert',
];

const QUICK_EXAMPLES_EN = [
  'how are you',
  'I live in Luxembourg',
  'thank you',
  'coffee',
  'hungry',
  'sorry',
];

interface WordBreakdownItem {
  term: string;
  loading: boolean;
  results: LodLookupResult[];
}

export const TranslatorView: React.FC<TranslatorViewProps> = ({
  allVocab,
  history,
  onSaveHistory,
  onDeleteHistory,
  onClearHistory,
  onAddToVocab,
}) => {
  const [direction, setDirection] = useState<TranslateDirection>('lb-en');
  const [query, setQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Track A: Fast full-sentence translation (Google Translate text-only)
  const [sentenceLoading, setSentenceLoading] = useState(false);
  const [sentenceResult, setSentenceResult] =
    useState<SentenceTranslationResult | null>(null);

  // Track B: Parallel LOD.lu full/phrase lookup
  const [lodLoading, setLodLoading] = useState(false);
  const [results, setResults] = useState<LodLookupResult[]>([]);

  // Track C: Progressive word-by-word LOD.lu breakdown for multi-word sentences
  const [wordBreakdown, setWordBreakdown] = useState<WordBreakdownItem[]>([]);
  const [breakdownTotal, setBreakdownTotal] = useState(0);
  const [breakdownDone, setBreakdownDone] = useState(0);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAccents, setShowAccents] = useState(false);
  const runIdRef = useRef(0);
  const savedRunRef = useRef<number>(-1);

  const recordHistoryOnce = (
    runId: number,
    dir: TranslateDirection,
    q: string,
    resultText: string
  ) => {
    if (!resultText.trim() || savedRunRef.current === runId) return;
    savedRunRef.current = runId;
    onSaveHistory({
      direction: dir,
      query: q,
      result: resultText.trim(),
    });
  };

  const runSearch = (raw: string, dir: TranslateDirection = direction) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    playSelect();

    const myRunId = ++runIdRef.current;
    setSearchedQuery(trimmed);

    // Reset both tracks
    setSentenceLoading(true);
    setSentenceResult(null);
    setLodLoading(true);
    setResults([]);
    setWordBreakdown([]);
    setBreakdownDone(0);
    setBreakdownTotal(0);

    // Track A: Full-sentence Google Translate (loads first independently!)
    fetchGoogleSentenceTranslation(trimmed, dir).then((res) => {
      if (runIdRef.current !== myRunId) return;
      setSentenceResult(res);
      setSentenceLoading(false);
      if (res.text) {
        recordHistoryOnce(myRunId, dir, trimmed, res.text);
      }
    });

    // Track B: Whole phrase / word lookup on LOD.lu + A1 index
    lookupLodDictionary(trimmed, dir, allVocab).then((found) => {
      if (runIdRef.current !== myRunId) return;
      setResults(found);
      setLodLoading(false);
      if (found[0]?.en) {
        recordHistoryOnce(myRunId, dir, trimmed, found[0].en);
      }
    });

    // Track C: Multi-word sentence breakdown — fetch EVERY word from LOD.lu in parallel
    const words = splitTermsForLod(trimmed);
    if (words.length >= 2) {
      setBreakdownTotal(words.length);
      setWordBreakdown(words.map((term) => ({ term, loading: true, results: [] })));

      words.forEach((word, idx) => {
        lookupLodDictionary(word, dir, allVocab).then((found) => {
          if (runIdRef.current !== myRunId) return;
          setWordBreakdown((prev) =>
            prev.map((entry, i) =>
              i === idx ? { ...entry, loading: false, results: found } : entry
            )
          );
          setBreakdownDone((c) => c + 1);
        });
      });
    }
  };

  const swapDirection = () => {
    playSelect();
    runIdRef.current += 1;
    const nextDir: TranslateDirection = direction === 'lb-en' ? 'en-lb' : 'lb-en';
    setDirection(nextDir);
    setResults([]);
    setSentenceResult(null);
    setWordBreakdown([]);
    setSearchedQuery(null);
    setSentenceLoading(false);
    setLodLoading(false);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const suggestions = direction === 'lb-en' ? QUICK_EXAMPLES_LB : QUICK_EXAMPLES_EN;

  return (
    <div className="h-full overflow-y-auto px-4 py-5 md:px-10 md:py-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              Dictionary & Sentence Translator
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--ink-primary)]">
              Luxembourgish ↔ English
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Full sentences load first via <strong>Google Translate</strong> while every word loads in parallel from <strong>LOD.lu</strong> for accurate dictionary meanings, idioms & native audio.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playSelect();
              setHistoryOpen(true);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[var(--border)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] sm:self-auto"
          >
            <History className="h-3.5 w-3.5" />
            History
            {history.length > 0 && (
              <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--accent)]">
                {history.length}
              </span>
            )}
          </button>
        </div>

        {/* Direction Switch + Search Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  playSelect();
                  runIdRef.current += 1;
                  setDirection('lb-en');
                  setResults([]);
                  setSentenceResult(null);
                  setWordBreakdown([]);
                  setSearchedQuery(null);
                }}
                className={`rounded-full px-3 py-1 transition ${
                  direction === 'lb-en'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Luxembourgish → English
              </button>
              <button
                type="button"
                onClick={swapDirection}
                className="rounded-full p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                title="Swap direction"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSelect();
                  runIdRef.current += 1;
                  setDirection('en-lb');
                  setResults([]);
                  setSentenceResult(null);
                  setWordBreakdown([]);
                  setSearchedQuery(null);
                }}
                className={`rounded-full px-3 py-1 transition ${
                  direction === 'en-lb'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                English → Luxembourgish
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 focus-within:border-[var(--accent)]">
              <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  direction === 'lb-en'
                    ? 'Type a word or full sentence (e.g. Wierder, Ech kommen aus Thailand)...'
                    : 'Type an English word or sentence (e.g. I live in Luxembourg)...'
                }
                className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!query.trim()}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-40"
            >
              Translate
            </button>
          </div>

          {/* Accent insert toggle (LB->EN) + quick examples */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {direction === 'lb-en' && (
              <button
                type="button"
                onClick={() => {
                  playSelect();
                  setShowAccents((v) => !v);
                }}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  showAccents
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Keyboard className="h-3 w-3" />
                {showAccents ? 'Hide accents' : 'Accents (ä ë é …)'}
              </button>
            )}
            <span className="ml-1 text-[11px] text-[var(--ink-muted)]">Try:</span>
            {suggestions.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setQuery(ex);
                  runSearch(ex);
                }}
                className="rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent)]"
              >
                {ex}
              </button>
            ))}
          </div>

          {direction === 'lb-en' && showAccents && (
            <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-2.5">
              <div className="flex flex-wrap items-center gap-1">
                {ACCENTS_LOWER.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setQuery((prev) => prev + ch)}
                    className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {ch}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {ACCENTS_UPPER.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setQuery((prev) => prev + ch)}
                    className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Results area: Track A (Google sentence) loads first, Track B/C (LOD) load independently */}
        {searchedQuery !== null ? (
          <div className="space-y-6 border-t border-[var(--border)] pt-5">
            {/* Track A: Full-Sentence Quick Translation (Google Translate text-only) */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-canvas)] px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  Full sentence translation · Google Translate
                </p>
                <a
                  href={
                    sentenceResult?.googleUrl ||
                    getGoogleTranslateWebUrl(searchedQuery, direction)
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent)]"
                >
                  Open Google Translate
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {sentenceLoading ? (
                <div className="mt-2.5 flex items-center gap-2 text-sm text-[var(--ink-muted)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Translating full sentence…
                </div>
              ) : sentenceResult?.text ? (
                <div className="mt-2 flex items-start justify-between gap-3">
                  <p className="font-display text-xl font-semibold text-[var(--ink-primary)]">
                    {sentenceResult.text}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy('sentence', sentenceResult.text!)}
                    className="shrink-0 rounded-full p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                    title="Copy translation"
                  >
                    {copiedId === 'sentence' ? (
                      <Check className="h-4 w-4 text-[var(--success)]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  Inline sentence preview unavailable — click “Open Google Translate” above, or inspect the LOD.lu dictionary entries below.
                </p>
              )}
            </section>

            {/* Track C: Word-by-word LOD.lu breakdown (for multi-word sentences) */}
            {wordBreakdown.length >= 2 && (
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                    Word-by-word LOD.lu breakdown
                  </h2>
                  {breakdownDone < breakdownTotal && (
                    <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-[var(--ink-muted)]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Loading LOD.lu ({breakdownDone}/{breakdownTotal})…
                    </span>
                  )}
                </div>

                <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                  {wordBreakdown.map((wb, idx) => {
                    const top = wb.results[0];
                    return (
                      <div
                        key={`${wb.term}-${idx}`}
                        className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="w-5 text-[11px] tabular-nums text-[var(--ink-muted)]">
                              {idx + 1}.
                            </span>
                            <span className="font-display text-base font-semibold text-[var(--ink-primary)]">
                              {top?.lu || wb.term}
                            </span>
                            {top?.gender && (
                              <AbbrHint
                                term={top.gender}
                                className="rounded bg-[var(--bg-subtle)]"
                              />
                            )}
                            <SpeakButton text={top?.lu || wb.term} />
                            {wb.loading ? (
                              <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                                <Loader2 className="h-3 w-3 animate-spin" />
                                Looking up…
                              </span>
                            ) : top?.source === 'proper-noun' ? (
                              <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                                Proper noun (skipped LOD)
                              </span>
                            ) : top ? (
                              <span className="text-sm font-medium text-[var(--accent)]">
                                — {top.en}
                              </span>
                            ) : (
                              <span className="text-xs text-[var(--ink-muted)]">
                                — No local match
                              </span>
                            )}
                          </div>
                          {top?.ipa && (
                            <p className="ml-6 text-[11px] text-[var(--ink-muted)]">
                              {top.ipa}
                            </p>
                          )}
                        </div>

                        {top?.source !== 'proper-noun' && (
                          <div className="ml-6 flex shrink-0 items-center gap-1.5 self-start sm:ml-0 sm:self-auto">
                            {onAddToVocab && !wb.loading && (
                              <button
                                type="button"
                                onClick={() => {
                                  playSelect();
                                  onAddToVocab({
                                    lu: top?.lu || wb.term,
                                    article: top?.article,
                                    gender: top?.gender,
                                    pos: mapPosForVocab(top?.pos),
                                    ipa: top?.ipa,
                                    en: top?.en || '',
                                    exampleLu: top?.exampleLu,
                                    exampleEn: top?.exampleEn,
                                  });
                                }}
                                className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                                title="Open New Word modal pre-filled with this word"
                              >
                                <Plus className="h-3 w-3" />
                                Add
                              </button>
                            )}
                            <a
                              href={top?.lodUrl || getLodUrl(wb.term)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                            >
                              LOD
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Track B: Exact Phrase / Idiom & LOD.lu Dictionary Matches */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                  LOD.lu Dictionary & Idioms
                </h2>
                {lodLoading && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Checking LOD.lu…
                  </span>
                )}
              </div>

              {lodLoading && results.length === 0 ? (
                <div className="py-6 text-xs text-[var(--ink-muted)]">
                  Searching LOD.lu entries and idioms…
                </div>
              ) : results.length === 0 ? (
                <div className="border-t border-[var(--border)] py-6 text-center">
                  <BookOpen className="mx-auto mb-2 h-6 w-6 text-[var(--ink-muted)] opacity-60" />
                  <p className="text-xs text-[var(--ink-muted)]">
                    No direct LOD.lu dictionary entry matched the full text — check the word-by-word breakdown above or search directly on LOD.lu.
                  </p>
                  {direction === 'lb-en' && (
                    <a
                      href={getLodUrl(searchedQuery)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3.5 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-subtle)]"
                    >
                      Open on LOD.lu
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                  {results.map((item) => {
                    const spoken = item.article ? `${item.article} ${item.lu}` : item.lu;
                    return (
                      <article key={item.id} className="py-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.article && (
                                <span className="text-xs font-medium text-[var(--accent)]">
                                  {item.article}
                                </span>
                              )}
                              <h3 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                                {item.lu}
                              </h3>
                              {item.gender && (
                                <AbbrHint
                                  term={item.gender}
                                  className="rounded bg-[var(--bg-subtle)]"
                                />
                              )}
                              {item.pos && (
                                <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium uppercase text-[var(--ink-muted)]">
                                  {item.pos}
                                </span>
                              )}
                              <SpeakButton text={spoken} />
                            </div>
                            {item.ipa && (
                              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                                {item.ipa}
                                <AbbrHint term="ipa" label="?" showIcon={false} />
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                item.source === 'lod-api'
                                  ? 'bg-[var(--success-soft)] text-[var(--success)]'
                                  : item.source === 'live-translate'
                                    ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                                    : item.source === 'proper-noun'
                                      ? 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                                      : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                              }`}
                            >
                              {item.source === 'lod-api'
                                ? 'LOD.lu API'
                                : item.source === 'live-translate'
                                  ? 'Live translate'
                                  : item.source === 'proper-noun'
                                    ? 'Proper noun'
                                    : 'A1 LOD Index'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(item.id, spoken)}
                              className="rounded-full p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent)]"
                              title="Copy Luxembourgish"
                            >
                              {copiedId === item.id ? (
                                <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                            {item.source !== 'proper-noun' && onAddToVocab && (
                              <button
                                type="button"
                                onClick={() => {
                                  playSelect();
                                  onAddToVocab({
                                    lu: item.lu,
                                    article: item.article,
                                    gender: item.gender,
                                    pos: mapPosForVocab(item.pos),
                                    ipa: item.ipa,
                                    en: item.en,
                                    exampleLu: item.exampleLu,
                                    exampleEn: item.exampleEn,
                                  });
                                }}
                                className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                                title="Open New Word modal pre-filled with this word"
                              >
                                <Plus className="h-3 w-3" />
                                Add
                              </button>
                            )}
                            {item.source !== 'proper-noun' && (
                              <a
                                href={item.lodUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                              >
                                LOD
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        </div>

                        <p className="mt-2 text-base font-semibold text-[var(--accent)]">
                          {item.en}
                        </p>

                        {item.idiomNote && (
                          <p className="mt-1 text-xs italic text-[var(--ink-muted)]">
                            Idiom note: {item.idiomNote}
                          </p>
                        )}

                        {item.exampleLu && (
                          <div className="mt-2.5 flex items-start justify-between gap-2 border-l-2 border-[var(--border)] pl-3 text-xs text-[var(--ink-muted)]">
                            <div>
                              <span className="font-medium text-[var(--ink-secondary)]">
                                {item.exampleLu}
                              </span>
                              {item.exampleEn && (
                                <span className="block">{item.exampleEn}</span>
                              )}
                            </div>
                            <SpeakButton text={item.exampleLu} />
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="border-t border-[var(--border)] pt-6 text-xs leading-relaxed text-[var(--ink-muted)]">
            <p className="font-semibold text-[var(--ink-secondary)]">
              Fast sentence overview + accurate LOD.lu breakdown
            </p>
            <p className="mt-1 max-w-2xl">
              Google Translate shows the full-sentence meaning immediately while every individual word loads independently from <strong>LOD.lu</strong> (including native audio, IPA, gender, and idiom notes).
            </p>
          </div>
        )}
      </div>

      <TranslationHistoryDrawer
        open={historyOpen}
        history={history}
        onClose={() => setHistoryOpen(false)}
        onSelect={(item) => {
          setDirection(item.direction);
          setQuery(item.query);
          runSearch(item.query, item.direction);
        }}
        onDelete={onDeleteHistory}
        onClearAll={onClearHistory}
      />
    </div>
  );
};
