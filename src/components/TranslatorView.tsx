import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Search,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  BookOpen,
} from 'lucide-react';
import type { VocabItem } from '../types';
import {
  lookupLodDictionary,
  type LodLookupResult,
  type TranslateDirection,
} from '../utils/lodTranslate';
import { getLodUrl } from '../utils/tts';
import { playSelect } from '../utils/sfx';
import { SpeakButton } from './SpeakButton';
import { AbbrHint } from './AbbrHint';

interface TranslatorViewProps {
  allVocab: VocabItem[];
}

const ACCENTS = ['ë', 'é', 'ä', '’'];

const QUICK_EXAMPLES_LB = [
  'Wierder',
  'Wéi geet et?',
  'Entschëllegt',
  'Keng Ursaach',
  'Lauschtert',
  'schaffen',
];

const QUICK_EXAMPLES_EN = [
  'how are you',
  'thank you',
  'coffee',
  'hungry',
  'sorry',
  'water',
];

export const TranslatorView: React.FC<TranslatorViewProps> = ({ allVocab }) => {
  const [direction, setDirection] = useState<TranslateDirection>('lb-en');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LodLookupResult[]>([]);
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);

  const runSearch = async (raw: string, dir: TranslateDirection = direction) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    playSelect();
    setLoading(true);
    setSearchedQuery(trimmed);

    const found = await lookupLodDictionary(trimmed, dir, allVocab);
    setResults(found);
    setLoading(false);

    setRecent((prev) =>
      [trimmed, ...prev.filter((x) => x.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6)
    );
  };

  const swapDirection = () => {
    playSelect();
    const nextDir: TranslateDirection = direction === 'lb-en' ? 'en-lb' : 'lb-en';
    setDirection(nextDir);
    setResults([]);
    setSearchedQuery(null);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const suggestions = direction === 'lb-en' ? QUICK_EXAMPLES_LB : QUICK_EXAMPLES_EN;

  return (
    <div className="h-full overflow-y-auto px-6 py-6 md:px-10">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="border-b border-[var(--border)] pb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            LOD.lu Dictionary Lookup
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--ink-primary)]">
            Luxembourgish ↔ English
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Powered strictly by <strong>LOD.lu</strong> and curated A1 idioms — no Google Translate, so expressions stay accurate.
          </p>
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
                  setDirection('lb-en');
                  setResults([]);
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
                  setDirection('en-lb');
                  setResults([]);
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
                    ? 'Type a Luxembourgish word or idiom (e.g. Wierder, Wéi geet et?)...'
                    : 'Type an English word or phrase (e.g. how are you, hungry, water)...'
                }
                className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-40"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Look up'}
            </button>
          </div>

          {/* Accent insert bar (LB->EN) + quick examples */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1">
              {direction === 'lb-en' && (
                <>
                  <span className="mr-0.5 text-[11px] text-[var(--ink-muted)]">Accents:</span>
                  {ACCENTS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setQuery((prev) => prev + ch)}
                      className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {ch}
                    </button>
                  ))}
                  <span className="mx-1.5 text-[var(--border-strong)]">|</span>
                </>
              )}
              <span className="mr-0.5 text-[11px] text-[var(--ink-muted)]">Try:</span>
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
          </div>

          {recent.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <span>Recent:</span>
              {recent.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setQuery(r);
                    runSearch(r);
                  }}
                  className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--accent)]"
                >
                  {r}
                </button>
              ))}
            </div>
          )}
        </form>

        {/* Results */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--ink-muted)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Searching LOD.lu & A1 index...
          </div>
        ) : searchedQuery !== null ? (
          results.length === 0 ? (
            <div className="border-t border-[var(--border)] py-10 text-center">
              <BookOpen className="mx-auto mb-3 h-7 w-7 text-[var(--ink-muted)] opacity-60" />
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                No exact match for “{searchedQuery}”
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Check the spelling or search directly on the official LOD.lu dictionary:
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {direction === 'lb-en' && (
                  <a
                    href={getLodUrl(searchedQuery)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                  >
                    Open article on LOD.lu
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <a
                  href="https://lod.lu/en/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-1.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-subtle)]"
                >
                  Search on LOD.lu
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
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
                          <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
                            {item.lu}
                          </h2>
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
                              : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          }`}
                        >
                          {item.source === 'lod-api' ? 'LOD.lu API' : 'A1 LOD Index'}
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
                        <a
                          href={item.lodUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                        >
                          LOD
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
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
          )
        ) : (
          <div className="border-t border-[var(--border)] pt-6 text-xs leading-relaxed text-[var(--ink-muted)]">
            <p className="font-semibold text-[var(--ink-secondary)]">
              Why LOD.lu instead of Google Translate?
            </p>
            <p className="mt-1 max-w-2xl">
              Luxembourgish idioms like <em>Wéi geet et?</em> or <em>Keng Ursaach</em> lose meaning when translated literally. Looking up lemmas and expressions directly against <strong>LOD.lu</strong> gives accurate dictionary definitions, grammatical gender, IPA, and native human audio.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
