import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Layers,
  Table2,
  Keyboard,
  Trash2,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Search,
  Shuffle,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Pencil,
} from 'lucide-react';
import { CHAPTERS } from '../data/a1/chapters';
import type { FlashcardRating, VocabItem } from '../types';
import { getLodUrl } from '../utils/tts';
import { playFlip, playRate, playSelect } from '../utils/sfx';
import { SpeakButton } from './SpeakButton';
import { AbbrHint } from './AbbrHint';
import { VocabDetailModal } from './VocabDetailModal';

interface VocabViewProps {
  allVocab: VocabItem[];
  ratings: Record<string, { rating: FlashcardRating; updatedAt: number }>;
  onRate: (vocabId: string, rating: FlashcardRating) => void;
  onEditCustom: (item: VocabItem) => void;
  onDeleteCustom: (vocabId: string) => void;
  onOpenAddVocab: () => void;
}

type PracticeMode = 'table' | 'flashcard' | 'typing';
type SessionSize = 10 | 20 | 'all';

const MAIN_CHAPTERS = CHAPTERS.filter((c) => !c.isReview);
const ACCENTS_LOWER = ['ä', 'ë', 'é', 'è', 'ê', 'à', 'â', 'ç', 'ô', 'ö', 'ü', '’'];
const ACCENTS_UPPER = ['Ä', 'Ë', 'É', 'È', 'Ê', 'À', 'Â', 'Ç', 'Ô', 'Ö', 'Ü'];

const CHAPTER_ORDER: Record<string, number> = CHAPTERS.reduce<Record<string, number>>(
  (acc, c, idx) => {
    acc[c.id] = idx;
    return acc;
  },
  { commands: CHAPTERS.length }
);

function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[.?!,;:]+/g, '')
    .replace(/\s+/g, ' ');
}

function checkTypingAnswer(input: string, item: VocabItem): boolean {
  const userNorm = normalizeAnswer(input);
  if (!userNorm) return false;

  const fullWord = item.article ? `${item.article} ${item.lu}` : item.lu;
  const targets = new Set<string>([
    normalizeAnswer(item.lu),
    normalizeAnswer(fullWord),
  ]);

  // Accept any variant separated by `/`
  if (item.lu.includes('/')) {
    for (const part of item.lu.split('/')) {
      const cleaned = normalizeAnswer(part);
      if (cleaned) targets.add(cleaned);
    }
  }

  return targets.has(userNorm);
}

export const VocabView: React.FC<VocabViewProps> = ({
  allVocab,
  ratings,
  onRate,
  onEditCustom,
  onDeleteCustom,
  onOpenAddVocab,
}) => {
  const [mode, setMode] = useState<PracticeMode>('table');
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]); // empty = all, max 2
  const [sessionSize, setSessionSize] = useState<SessionSize>('all');
  const [againOnly, setAgainOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Popup detail card & delete confirmation state
  const [detailId, setDetailId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<VocabItem | null>(null);

  // Typing mode state
  const [typedInput, setTypedInput] = useState('');
  const [typingResult, setTypingResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [showAccents, setShowAccents] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const toggleChapter = (chapterId: string) => {
    playSelect();
    setSelectedChapters((prev) => {
      if (prev.includes(chapterId)) {
        return prev.filter((id) => id !== chapterId);
      }
      // Allow picking 1 or 2 chapters; selecting a 3rd replaces the oldest
      if (prev.length >= 2) {
        return [prev[1], chapterId];
      }
      return [...prev, chapterId];
    });
    setCardIndex(0);
    setFlipped(false);
    setTypedInput('');
    setTypingResult('idle');
    setShowHint(false);
  };

  const baseFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allVocab.filter((v) => {
      if (selectedChapters.length > 0 && !selectedChapters.includes(v.chapterId)) {
        return false;
      }
      if (againOnly && ratings[v.id]?.rating !== 'again') return false;
      if (!q) return true;
      return (
        v.lu.toLowerCase().includes(q) ||
        v.en.toLowerCase().includes(q)
      );
    });

    // Always sort A–Z grouped by chapter order (K1 A–Z, K2 A–Z, ..., WK, CMD)
    const sorted = [...list].sort((a, b) => {
      const ca = CHAPTER_ORDER[a.chapterId] ?? 999;
      const cb = CHAPTER_ORDER[b.chapterId] ?? 999;
      if (ca !== cb) return ca - cb;
      return a.lu.localeCompare(b.lu, 'lb', { sensitivity: 'base' });
    });

    if (shuffleSeed === 0 || mode === 'table') return sorted;
    const arr = [...sorted];
    let s = shuffleSeed;
    for (let i = arr.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [allVocab, selectedChapters, againOnly, ratings, query, shuffleSeed, mode]);

  // Apply session word limit (10 / 20 / All) in practice modes
  const deck = useMemo(() => {
    if (mode === 'table' || sessionSize === 'all') return baseFiltered;
    return baseFiltered.slice(0, sessionSize);
  }, [baseFiltered, mode, sessionSize]);

  const safeIndex = deck.length > 0 ? cardIndex % deck.length : 0;
  const activeCard = deck[safeIndex];

  const detailIndex = detailId
    ? baseFiltered.findIndex((v) => v.id === detailId)
    : -1;
  const detailItem = detailIndex >= 0 ? baseFiltered[detailIndex] : null;

  useEffect(() => {
    if (mode !== 'flashcard' || detailId) return;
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
  }, [mode, detailId]);

  const ratingLabel = (r?: FlashcardRating) => {
    if (r === 'easy')
      return <span className="rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--success)]">Easy</span>;
    if (r === 'good')
      return <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">Good</span>;
    if (r === 'again')
      return <span className="rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--danger)]">Again</span>;
    return <span className="text-[11px] text-[var(--ink-muted)]">—</span>;
  };

  const resetTypingCard = () => {
    setTypedInput('');
    setTypingResult('idle');
    setShowHint(false);
  };

  const handleTypingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCard) return;

    if (typingResult !== 'idle') {
      // Advance to next card
      playSelect();
      resetTypingCard();
      setCardIndex((i) => i + 1);
      return;
    }

    const correct = checkTypingAnswer(typedInput, activeCard);
    setTypingResult(correct ? 'correct' : 'wrong');
    setScore((s) => ({
      correct: s.correct + (correct ? 1 : 0),
      total: s.total + 1,
    }));
    playRate(correct ? 'easy' : 'again');
    onRate(activeCard.id, correct ? 'good' : 'again');
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-5 md:px-10 md:py-6">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[var(--ink-primary)]">
              Vocabulary & Practice
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Click any word to open its card, or practice with Flashcards & Typing decks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              <button
                onClick={() => {
                  playSelect();
                  setMode('typing');
                  resetTypingCard();
                  setScore({ correct: 0, total: 0 });
                }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                  mode === 'typing'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                Typing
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

        {/* Filters & Practice Deck Builder */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-9 min-w-[180px] flex-1 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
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

            <button
              onClick={() => {
                playSelect();
                setAgainOnly((a) => !a);
                setCardIndex(0);
                resetTypingCard();
              }}
              className={`flex h-9 items-center rounded-lg border px-3 text-xs font-medium transition ${
                againOnly
                  ? 'border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)]'
                  : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              Again only
            </button>

            {mode !== 'table' && (
              <button
                onClick={() => {
                  playSelect();
                  setShuffleSeed(Date.now());
                  setCardIndex(0);
                  setFlipped(false);
                  resetTypingCard();
                }}
                className="flex h-9 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                title="Shuffle deck"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle
              </button>
            )}
          </div>

          {/* Chapter pills (pick 1–2 chapters) + Session word count (10 / 20 / All) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1">
              <button
                onClick={() => {
                  playSelect();
                  setSelectedChapters([]);
                  setCardIndex(0);
                  resetTypingCard();
                }}
                className={`rounded-full border px-2.5 py-0.5 font-medium transition ${
                  selectedChapters.length === 0
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                All
              </button>
              {MAIN_CHAPTERS.map((c) => {
                const active = selectedChapters.includes(c.id);
                return (
                  <button
                    key={c.id}
                    onClick={() => toggleChapter(c.id)}
                    className={`rounded-full border px-2.5 py-0.5 font-medium transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                    }`}
                    title={`Select up to 2 chapters (${c.titleLu}: ${c.titleEn})`}
                  >
                    {c.code}
                  </button>
                );
              })}
              <button
                onClick={() => toggleChapter('commands')}
                className={`rounded-full border px-2.5 py-0.5 font-medium transition ${
                  selectedChapters.includes('commands')
                    ? 'border-[var(--warning)]/50 bg-[var(--warning-soft)] text-[var(--warning)]'
                    : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                }`}
                title="Textbook exercise commands (Lauschtert, Liest, Kräizt un...)"
              >
                CMD
              </button>
              <span className="ml-1 text-[11px] text-[var(--ink-muted)]">
                (pick 1–2)
              </span>
            </div>

            {mode !== 'table' && (
              <div className="flex items-center gap-1">
                <span className="mr-1 text-[11px] text-[var(--ink-muted)]">Deck:</span>
                {([10, 20, 'all'] as SessionSize[]).map((sz) => (
                  <button
                    key={String(sz)}
                    onClick={() => {
                      playSelect();
                      setSessionSize(sz);
                      setCardIndex(0);
                      setFlipped(false);
                      resetTypingCard();
                    }}
                    className={`rounded-full border px-2.5 py-0.5 font-medium tabular-nums transition ${
                      sessionSize === sz
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {sz === 'all' ? `All (${baseFiltered.length})` : `${sz} words`}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mode 1: Scannable Table (click any row to pop open word card) */}
        {mode === 'table' && (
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
                {baseFiltered.map((v) => {
                  const ch = CHAPTERS.find((c) => c.id === v.chapterId);
                  const spoken = v.article ? `${v.article} ${v.lu}` : v.lu;
                  return (
                    <tr
                      key={v.id}
                      onClick={() => {
                        playFlip();
                        setDetailId(v.id);
                      }}
                      className="cursor-pointer border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--bg-subtle)]/70"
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
                        {v.chapterId === 'commands' ? (
                          <span className="rounded bg-[var(--warning-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--warning)]">
                            CMD
                          </span>
                        ) : (
                          ch?.code ?? '—'
                        )}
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
                            onClick={(e) => e.stopPropagation()}
                            className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                            title="Open in LOD.lu dictionary"
                          >
                            LOD
                          </a>
                          {v.isCustom && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playSelect();
                                  onEditCustom(v);
                                }}
                                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                                title="Edit word"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playSelect();
                                  setPendingDelete(v);
                                }}
                                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                                title="Delete word"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Mode 2: Flashcards */}
        {mode === 'flashcard' && (
          <div className="mx-auto max-w-xl py-4">
            {activeCard ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs tabular-nums text-[var(--ink-muted)]">
                  <span>
                    Card {safeIndex + 1} / {deck.length}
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
                      setCardIndex((i) => (i - 1 + deck.length) % deck.length);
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
                No vocabulary found for this deck filter.
              </p>
            )}
          </div>
        )}

        {/* Mode 3: Typing Practice */}
        {mode === 'typing' && (
          <div className="mx-auto max-w-xl py-4">
            {activeCard ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs tabular-nums text-[var(--ink-muted)]">
                  <span>
                    Word {safeIndex + 1} / {deck.length}
                  </span>
                  <span>
                    Score: {score.correct} / {score.total}
                  </span>
                </div>

                <form
                  onSubmit={handleTypingSubmit}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-7 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          activeCard.chapterId === 'commands'
                            ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                        }`}
                      >
                        {activeCard.chapterId === 'commands'
                          ? 'CMD'
                          : CHAPTERS.find((c) => c.id === activeCard.chapterId)?.code ?? 'A1'}
                      </span>
                      <AbbrHint term={activeCard.pos} label={activeCard.pos} />
                      {activeCard.gender && (
                        <AbbrHint
                          term={activeCard.gender}
                          className="rounded bg-[var(--bg-subtle)]"
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playSelect();
                        setShowHint((h) => !h);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--accent)]"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {showHint ? 'Hide hint' : 'Hint'}
                    </button>
                  </div>

                  <p className="mt-5 text-center text-xs uppercase tracking-wider text-[var(--ink-muted)]">
                    Type the Luxembourgish word for
                  </p>
                  <h2 className="mt-1 text-center text-2xl font-semibold text-[var(--ink-primary)]">
                    {activeCard.en}
                  </h2>

                  {showHint && (
                    <p className="mt-2 text-center text-xs text-[var(--accent)]">
                      Starts with “{activeCard.lu.slice(0, 2)}…”{' '}
                      {activeCard.ipa && <span className="ml-1 text-[var(--ink-muted)]">{activeCard.ipa}</span>}
                    </p>
                  )}

                  <div className="mt-5">
                    <input
                      autoFocus
                      value={typedInput}
                      onChange={(e) => {
                        setTypedInput(e.target.value);
                        if (typingResult !== 'idle') setTypingResult('idle');
                      }}
                      placeholder="Type your answer..."
                      className={`w-full rounded-xl border px-4 py-3 text-center font-display text-lg focus:outline-none ${
                        typingResult === 'correct'
                          ? 'border-[var(--success)] bg-[var(--success-soft)]/50 text-[var(--success)]'
                          : typingResult === 'wrong'
                            ? 'border-[var(--danger)] bg-[var(--danger-soft)]/40 text-[var(--danger)]'
                            : 'border-[var(--border)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] focus:border-[var(--accent)]'
                      }`}
                    />
                    <div className="mt-2.5 flex flex-col items-center">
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

                      {showAccents && (
                        <div className="mt-2 w-full space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-2.5">
                          <div className="flex flex-wrap items-center justify-center gap-1">
                            {ACCENTS_LOWER.map((ch) => (
                              <button
                                key={ch}
                                type="button"
                                onClick={() => setTypedInput((prev) => prev + ch)}
                                className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                              >
                                {ch}
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center justify-center gap-1">
                            {ACCENTS_UPPER.map((ch) => (
                              <button
                                key={ch}
                                type="button"
                                onClick={() => setTypedInput((prev) => prev + ch)}
                                className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                              >
                                {ch}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {typingResult === 'correct' && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-[var(--success)]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Correct!</span>
                      <SpeakButton text={activeCard.article ? `${activeCard.article} ${activeCard.lu}` : activeCard.lu} />
                    </div>
                  )}

                  {typingResult === 'wrong' && (
                    <div className="mt-4 flex flex-col items-center gap-1 text-center text-sm">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--danger)]">
                        <XCircle className="h-4 w-4" />
                        Answer:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                          {activeCard.article ? `${activeCard.article} ` : ''}
                          {activeCard.lu}
                        </span>
                        <SpeakButton text={activeCard.article ? `${activeCard.article} ${activeCard.lu}` : activeCard.lu} />
                      </div>
                    </div>
                  )}

                  <div className="mt-6 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSelect();
                        resetTypingCard();
                        setCardIndex((i) => (i - 1 + deck.length) % deck.length);
                      }}
                      className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Prev
                    </button>

                    <button
                      type="submit"
                      className="rounded-full bg-[var(--accent)] px-6 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                    >
                      {typingResult === 'idle' ? 'Check (Enter)' : 'Next word (Enter)'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playSelect();
                        resetTypingCard();
                        setCardIndex((i) => i + 1);
                      }}
                      className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Skip
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
                No vocabulary found for this deck filter.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Vocab Detail Popup Card */}
      <VocabDetailModal
        item={detailItem}
        rating={detailItem ? ratings[detailItem.id]?.rating : undefined}
        onClose={() => setDetailId(null)}
        onRate={onRate}
        onEdit={onEditCustom}
        onPrev={
          baseFiltered.length > 1 && detailIndex >= 0
            ? () => {
                const prevIdx = (detailIndex - 1 + baseFiltered.length) % baseFiltered.length;
                setDetailId(baseFiltered[prevIdx].id);
              }
            : undefined
        }
        onNext={
          baseFiltered.length > 1 && detailIndex >= 0
            ? () => {
                const nextIdx = (detailIndex + 1) % baseFiltered.length;
                setDetailId(baseFiltered[nextIdx].id);
              }
            : undefined
        }
      />

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/25 backdrop-blur-[1px]"
            onClick={() => setPendingDelete(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
              Delete this word?
            </h3>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Are you sure you want to delete{' '}
              <strong className="text-[var(--ink-primary)]">
                {pendingDelete.article ? `${pendingDelete.article} ` : ''}
                {pendingDelete.lu}
              </strong>{' '}
              ({pendingDelete.en})? This cannot be undone.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  playSelect();
                  setPendingDelete(null);
                }}
                className="rounded-full border border-[var(--border)] px-4 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  playRate('again');
                  onDeleteCustom(pendingDelete.id);
                  if (detailId === pendingDelete.id) setDetailId(null);
                  setPendingDelete(null);
                }}
                className="rounded-full bg-[var(--danger)] px-4 py-1.5 text-xs font-medium text-white hover:opacity-90"
              >
                Yes, delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
