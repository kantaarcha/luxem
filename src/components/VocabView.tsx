import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Layers,
  Table2,
  Trash2,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Search,
  Shuffle,
  ExternalLink,
} from 'lucide-react';
import { CHAPTERS } from '../data/a1/chapters';
import type { FlashcardRating, VocabItem } from '../types';
import { getLodUrl } from '../utils/tts';
import { playFlip, playRate, playSelect } from '../utils/sfx';
import { SpeakButton } from './SpeakButton';
import { AbbrHint } from './AbbrHint';

interface VocabViewProps {
  allVocab: VocabItem[];
  ratings: Record<string, { rating: FlashcardRating; updatedAt: number }>;
  onRate: (vocabId: string, rating: FlashcardRating) => void;
  onDeleteCustom: (vocabId: string) => void;
  onOpenAddVocab: () => void;
}

export const VocabView: React.FC<VocabViewProps> = ({
  allVocab,
  ratings,
  onRate,
  onDeleteCustom,
  onOpenAddVocab,
}) => {
  const [mode, setMode] = useState<'table' | 'flashcard'>('table');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [againOnly, setAgainOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allVocab.filter((v) => {
      if (chapterFilter !== 'all' && v.chapterId !== chapterFilter) return false;
      if (againOnly && ratings[v.id]?.rating !== 'again') return false;
      if (!q) return true;
      return (
        v.lu.toLowerCase().includes(q) ||
        v.en.toLowerCase().includes(q)
      );
    });
    if (shuffleSeed === 0) return list;
    // Deterministic Fisher-Yates shuffle per seed
    const arr = [...list];
    let s = shuffleSeed;
    for (let i = arr.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [allVocab, chapterFilter, againOnly, ratings, query, shuffleSeed]);

  const safeIndex = filtered.length > 0 ? cardIndex % filtered.length : 0;
  const activeCard = filtered[safeIndex];

  useEffect(() => {
    if (mode !== 'flashcard') return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        playFlip();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        playSelect();
        setFlipped(false);
        setCardIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft') {
        playSelect();
        setFlipped(false);
        setCardIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [mode]);

  const ratingLabel = (r?: FlashcardRating) => {
    if (r === 'easy')
      return <span className="rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--success)]">Easy</span>;
    if (r === 'good')
      return <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">Good</span>;
    if (r === 'again')
      return <span className="rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--danger)]">Again</span>;
    return <span className="text-[11px] text-[var(--ink-muted)]">—</span>;
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-6 md:px-10">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[var(--ink-primary)]">
              Vocabulary & Flashcards
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Core A1 vocabulary with English meanings, dictionary audio, and your custom word list.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5">
              <button
                onClick={() => {
                  playSelect();
                  setMode('table');
                }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                  mode === 'table'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                onClick={() => {
                  playSelect();
                  setMode('flashcard');
                  setFlipped(false);
                }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                  mode === 'flashcard'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Flashcards
              </button>
            </div>
            <button
              onClick={onOpenAddVocab}
              className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add word
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCardIndex(0);
              }}
              placeholder="Search Luxembourgish or English..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>
          <select
            value={chapterFilter}
            onChange={(e) => {
              setChapterFilter(e.target.value);
              setCardIndex(0);
              setFlipped(false);
            }}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] py-1.5 pl-3 pr-8 text-sm focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">All chapters ({allVocab.length})</option>
            {CHAPTERS.filter((c) => !c.isReview).map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.titleLu}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setAgainOnly((a) => !a);
              setCardIndex(0);
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              againOnly
                ? 'border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)]'
                : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            Again only
          </button>

          {mode === 'flashcard' && (
            <button
              onClick={() => {
                setShuffleSeed(Date.now());
                setCardIndex(0);
                setFlipped(false);
              }}
              className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              title="Shuffle deck"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </button>
          )}
        </div>

        {mode === 'table' ? (
          <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--ink-muted)]">
                  <th className="px-4 py-2.5">Word</th>
                  <th className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1">
                      IPA <AbbrHint term="ipa" label="?" showIcon={false} />
                    </span>
                  </th>
                  <th className="px-4 py-2.5">Meaning (English)</th>
                  <th className="px-4 py-2.5">Ch.</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="w-20 px-4 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => {
                  const ch = CHAPTERS.find((c) => c.id === v.chapterId);
                  const spoken = v.article ? `${v.article} ${v.lu}` : v.lu;
                  return (
                    <tr
                      key={v.id}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--bg-subtle)]/60"
                    >
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          {v.article && (
                            <span className="text-xs font-medium text-[var(--accent)]">
                              {v.article}
                            </span>
                          )}
                          <span className="font-display font-semibold text-[var(--ink-primary)]">
                            {v.lu}
                          </span>
                          {v.gender && (
                            <AbbrHint
                              term={v.gender}
                              className="rounded bg-[var(--bg-subtle)]"
                            />
                          )}
                          <SpeakButton text={spoken} />
                          {v.isCustom && (
                            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                              Custom
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {v.ipa || '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-[var(--ink-secondary)]">
                        {v.en}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium tabular-nums text-[var(--ink-muted)]">
                        {ch?.code ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        {ratingLabel(ratings[v.id]?.rating)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={getLodUrl(v.lu)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                            title="Open in LOD.lu dictionary"
                          >
                            LOD
                          </a>
                          {v.isCustom && (
                            <button
                              onClick={() => onDeleteCustom(v.id)}
                              className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                              title="Delete word"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Flashcard Practice */
          <div className="mx-auto max-w-xl py-4">
            {activeCard ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs tabular-nums text-[var(--ink-muted)]">
                  <span>
                    Card {safeIndex + 1} / {filtered.length}
                  </span>
                  <span>Space: flip · ←/→: navigate</span>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    playFlip();
                    setFlipped((f) => !f);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      playFlip();
                      setFlipped((f) => !f);
                    }
                  }}
                  className="flex min-h-[260px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-8 text-center shadow-xs transition hover:border-[var(--accent)]/40"
                >
                  {!flipped ? (
                    <>
                      <div className="flex items-center gap-1.5">
                        {activeCard.article && (
                          <span className="text-sm font-medium text-[var(--accent)]">
                            {activeCard.article}
                          </span>
                        )}
                        {activeCard.gender && (
                          <AbbrHint
                            term={activeCard.gender}
                            className="rounded bg-[var(--bg-subtle)]"
                          />
                        )}
                      </div>
                      <h2 className="font-display mt-1 text-4xl font-semibold text-[var(--ink-primary)]">
                        {activeCard.lu}
                      </h2>
                      <div className="mt-3 flex items-center gap-2">
                        <SpeakButton
                          text={activeCard.article ? `${activeCard.article} ${activeCard.lu}` : activeCard.lu}
                          label="Listen"
                          size="md"
                        />
                        {activeCard.ipa && (
                          <span className="text-xs text-[var(--ink-muted)]">
                            {activeCard.ipa}
                          </span>
                        )}
                      </div>
                      <span className="mt-6 flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                        <RotateCw className="h-3 w-3" />
                        Click to reveal meaning
                      </span>
                    </>
                  ) : (
                    <>
                      <p className="font-display text-lg font-medium text-[var(--ink-muted)]">
                        {activeCard.article ? `${activeCard.article} ` : ''}
                        {activeCard.lu}
                      </p>
                      <h2 className="mt-2 text-2xl font-semibold text-[var(--accent)]">
                        {activeCard.en}
                      </h2>
                      {activeCard.exampleLu && (
                        <div className="mt-5 flex items-center gap-2 rounded-xl bg-[var(--bg-canvas)] px-4 py-2.5 text-xs">
                          <div className="text-left">
                            <p className="font-medium text-[var(--ink-primary)]">
                              {activeCard.exampleLu}
                            </p>
                            {activeCard.exampleEn && (
                              <p className="mt-0.5 text-[var(--ink-secondary)]">
                                {activeCard.exampleEn}
                              </p>
                            )}
                          </div>
                          <SpeakButton text={activeCard.exampleLu} />
                        </div>
                      )}
                      <a
                        href={getLodUrl(activeCard.lu)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--accent)]"
                      >
                        Check native audio on LOD.lu
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      playSelect();
                      setFlipped(false);
                      setCardIndex((i) => (i - 1 + filtered.length) % filtered.length);
                    }}
                    className="rounded-full border border-[var(--border)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        playRate('again');
                        onRate(activeCard.id, 'again');
                        setFlipped(false);
                        setCardIndex((i) => i + 1);
                      }}
                      className="rounded-full border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-1.5 text-xs font-medium text-[var(--danger)]"
                    >
                      Again
                    </button>
                    <button
                      onClick={() => {
                        playRate('good');
                        onRate(activeCard.id, 'good');
                        setFlipped(false);
                        setCardIndex((i) => i + 1);
                      }}
                      className="rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-1.5 text-xs font-medium text-[var(--accent)]"
                    >
                      Good
                    </button>
                    <button
                      onClick={() => {
                        playRate('easy');
                        onRate(activeCard.id, 'easy');
                        setFlipped(false);
                        setCardIndex((i) => i + 1);
                      }}
                      className="rounded-full border border-[var(--success)]/30 bg-[var(--success-soft)] px-4 py-1.5 text-xs font-medium text-[var(--success)]"
                    >
                      Easy
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      playSelect();
                      setFlipped(false);
                      setCardIndex((i) => i + 1);
                    }}
                    className="rounded-full border border-[var(--border)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
                No vocabulary found for this filter.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
