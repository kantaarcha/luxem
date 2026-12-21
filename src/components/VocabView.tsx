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
} from 'lucide-react';
import { CHAPTERS } from '../data/a1/chapters';
import type { FlashcardRating, VocabItem } from '../types';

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
  const [query, setQuery] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allVocab.filter((v) => {
      if (chapterFilter !== 'all' && v.chapterId !== chapterFilter) return false;
      if (!q) return true;
      return (
        v.lu.toLowerCase().includes(q) ||
        v.th.toLowerCase().includes(q) ||
        (v.en ?? '').toLowerCase().includes(q)
      );
    });
  }, [allVocab, chapterFilter, query]);

  const safeIndex = filtered.length > 0 ? cardIndex % filtered.length : 0;
  const activeCard = filtered[safeIndex];

  useEffect(() => {
    if (mode !== 'flashcard') return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        setFlipped(false);
        setCardIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setCardIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [mode]);

  const ratingLabel = (r?: FlashcardRating) => {
    if (r === 'easy')
      return <span className="rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--success)]">แม่นแล้ว</span>;
    if (r === 'good')
      return <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">พอจำได้</span>;
    if (r === 'again')
      return <span className="rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--danger)]">ทวนซ้ำ</span>;
    return <span className="text-[11px] text-[var(--ink-muted)]">—</span>;
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-6 md:px-10">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[var(--ink-primary)]">
              คลังคำศัพท์ & Flashcards
            </h1>
            <p className="font-thai mt-1 text-sm text-[var(--ink-secondary)]">
              รวมคำศัพท์พื้นฐาน A1 และคำศัพท์ที่คุณจดเพิ่มเองจากในหนังสือ
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5">
              <button
                onClick={() => setMode('table')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                  mode === 'table'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                ตาราง
              </button>
              <button
                onClick={() => {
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
              เพิ่มคำศัพท์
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
              placeholder="ค้นหาคำศัพท์..."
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
            className="rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">ทุกบท ({allVocab.length})</option>
            {CHAPTERS.filter((c) => !c.isReview).map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.titleLu}
              </option>
            ))}
          </select>
        </div>

        {mode === 'table' ? (
          <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--ink-muted)]">
                  <th className="px-4 py-2.5">คำศัพท์</th>
                  <th className="px-4 py-2.5">คำอ่าน</th>
                  <th className="px-4 py-2.5">ความหมาย</th>
                  <th className="px-4 py-2.5">บท</th>
                  <th className="px-4 py-2.5">สถานะ</th>
                  <th className="px-4 py-2.5 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => {
                  const ch = CHAPTERS.find((c) => c.id === v.chapterId);
                  return (
                    <tr
                      key={v.id}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--bg-subtle)]/60"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-baseline gap-1.5">
                          {v.article && (
                            <span className="text-xs font-medium text-[var(--accent)]">
                              {v.article}
                            </span>
                          )}
                          <span className="font-display font-semibold text-[var(--ink-primary)]">
                            {v.lu}
                          </span>
                          {v.isCustom && (
                            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                              ส่วนตัว
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {v.pronunciationTh}
                      </td>
                      <td className="font-thai px-4 py-3 text-sm text-[var(--ink-secondary)]">
                        {v.th}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium tabular-nums text-[var(--ink-muted)]">
                        {ch?.code ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        {ratingLabel(ratings[v.id]?.rating)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {v.isCustom && (
                          <button
                            onClick={() => onDeleteCustom(v.id)}
                            className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                            title="ลบคำศัพท์นี้"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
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
                    ใบที่ {safeIndex + 1} / {filtered.length}
                  </span>
                  <span>กด Space เพื่อพลิกการ์ด · ←/→ เปลี่ยนใบ</span>
                </div>

                <button
                  onClick={() => setFlipped((f) => !f)}
                  className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-8 text-center shadow-xs transition hover:border-[var(--accent)]/40"
                >
                  {!flipped ? (
                    <>
                      {activeCard.article && (
                        <span className="text-sm font-medium text-[var(--accent)]">
                          {activeCard.article}
                        </span>
                      )}
                      <h2 className="font-display mt-1 text-4xl font-semibold text-[var(--ink-primary)]">
                        {activeCard.lu}
                      </h2>
                      <p className="mt-3 text-xs text-[var(--ink-muted)]">
                        {activeCard.pronunciationTh}
                      </p>
                      <span className="mt-6 flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                        <RotateCw className="h-3 w-3" />
                        แตะเพื่อดูคำแปล
                      </span>
                    </>
                  ) : (
                    <>
                      <p className="font-display text-lg font-medium text-[var(--ink-muted)]">
                        {activeCard.article ? `${activeCard.article} ` : ''}
                        {activeCard.lu}
                      </p>
                      <h2 className="font-thai mt-2 text-2xl font-semibold text-[var(--accent)]">
                        {activeCard.th}
                      </h2>
                      {activeCard.en && (
                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          {activeCard.en}
                        </p>
                      )}
                      {activeCard.exampleLu && (
                        <div className="mt-5 rounded-xl bg-[var(--bg-canvas)] px-4 py-2.5 text-xs">
                          <p className="font-medium text-[var(--ink-primary)]">
                            {activeCard.exampleLu}
                          </p>
                          {activeCard.exampleTh && (
                            <p className="font-thai mt-0.5 text-[var(--ink-secondary)]">
                              {activeCard.exampleTh}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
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
                        onRate(activeCard.id, 'again');
                        setFlipped(false);
                        setCardIndex((i) => i + 1);
                      }}
                      className="font-thai rounded-full border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-1.5 text-xs font-medium text-[var(--danger)]"
                    >
                      ยังจำไม่ได้
                    </button>
                    <button
                      onClick={() => {
                        onRate(activeCard.id, 'good');
                        setFlipped(false);
                        setCardIndex((i) => i + 1);
                      }}
                      className="font-thai rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-1.5 text-xs font-medium text-[var(--accent)]"
                    >
                      พอจำได้
                    </button>
                    <button
                      onClick={() => {
                        onRate(activeCard.id, 'easy');
                        setFlipped(false);
                        setCardIndex((i) => i + 1);
                      }}
                      className="font-thai rounded-full border border-[var(--success)]/30 bg-[var(--success-soft)] px-4 py-1.5 text-xs font-medium text-[var(--success)]"
                    >
                      แม่นแล้ว
                    </button>
                  </div>

                  <button
                    onClick={() => {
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
              <p className="font-thai py-10 text-center text-sm text-[var(--ink-muted)]">
                ไม่พบคำศัพท์ในตัวกรองนี้
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
