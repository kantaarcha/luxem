import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  BookOpen,
  Headphones,
  Layers,
} from 'lucide-react';
import { CHAPTERS, SDL_LINKS } from '../data/a1/chapters';
import type { Chapter, StudyState, VocabItem } from '../types';
import { getChapterProgress } from '../utils/storage';

interface HomeOverviewProps {
  state: StudyState;
  allVocab: VocabItem[];
  onOpenChapter: (chapterId: string) => void;
  onToggleComplete: (chapterId: string) => void;
  onOpenVocab: () => void;
  onOpenInstructions: () => void;
}

export const HomeOverview: React.FC<HomeOverviewProps> = ({
  state,
  allVocab,
  onOpenChapter,
  onToggleComplete,
  onOpenVocab,
  onOpenInstructions,
}) => {
  const lastChapter: Chapter =
    CHAPTERS.find((c) => c.id === state.lastChapterId) ?? CHAPTERS[0];
  const lastProgress = getChapterProgress(state, lastChapter.id);

  const completedCount = CHAPTERS.filter(
    (c) => state.progress[c.id]?.completed
  ).length;
  const pct = Math.round((completedCount / CHAPTERS.length) * 100);
  const reviewedCount = Object.keys(state.flashcardRatings).length;

  return (
    <div className="h-full overflow-y-auto px-6 py-6 md:px-10">
      <div className="mx-auto max-w-5xl space-y-7">
        {/* Editorial greeting + Continue action */}
        <section className="flex flex-col gap-5 border-b border-[var(--border)] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              Schwätzt Dir Lëtzebuergesch? · Niveau A1
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-4xl">
              Moien — พร้อมเรียนต่อแล้วครับ
            </h1>
            <p className="font-thai mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
              โต๊ะเรียนส่วนตัวสำหรับอ่านหนังสือ PDF ภาษาลักเซมเบิร์กควบคู่กับคำแปลไทย คำสั่งโจทย์ และไฟล์เสียง
            </p>
          </div>

          <button
            onClick={() => onOpenChapter(lastChapter.id)}
            className="flex shrink-0 items-center gap-3 rounded-2xl border border-[var(--accent)]/20 bg-[var(--accent)] px-5 py-3 text-left text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
          >
            <div>
              <p className="font-thai text-[11px] opacity-80">เรียนต่อจากล่าสุด</p>
              <p className="font-display text-base font-semibold leading-tight">
                {lastChapter.titleLu}
                <span className="ml-2 font-latin text-xs font-normal opacity-80 tabular-nums">
                  หน้า {lastProgress.lastPage || 1}
                </span>
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </section>

        {/* Compact status strip (Workspace style) */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] px-4 py-3.5">
            <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
              <span className="font-thai">ความคืบหน้าบทเรียน</span>
              <span className="font-semibold tabular-nums text-[var(--ink-primary)]">
                {completedCount} / {CHAPTERS.length}
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
              <div
                className="h-full rounded-full bg-[var(--success)] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <button
            onClick={onOpenVocab}
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] px-4 py-3.5 text-left transition hover:bg-[var(--bg-subtle)]"
          >
            <div>
              <p className="font-thai text-xs text-[var(--ink-muted)]">คลังคำศัพท์ A1</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--ink-primary)]">
                {allVocab.length} คำ{' '}
                <span className="font-thai text-xs font-normal text-[var(--ink-muted)]">
                  (ทวนแล้ว {reviewedCount})
                </span>
              </p>
            </div>
            <Layers className="h-5 w-5 text-[var(--accent)]" />
          </button>

          <button
            onClick={onOpenInstructions}
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] px-4 py-3.5 text-left transition hover:bg-[var(--bg-subtle)]"
          >
            <div>
              <p className="font-thai text-xs text-[var(--ink-muted)]">ตัวช่วยอ่านหนังสือ</p>
              <p className="font-thai mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                พจนานุกรมคำสั่งโจทย์
              </p>
            </div>
            <BookOpen className="h-5 w-5 text-[var(--accent)]" />
          </button>
        </section>

        {/* Gmail-inspired scannable chapter inbox list */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              สารบัญบทเรียน A1
            </h2>
            <a
              href={SDL_LINKS.a1Home}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              หน้าเว็บต้นฉบับ sdl.inll.lu
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)]">
            {CHAPTERS.map((chapter, idx) => {
              const p = getChapterProgress(state, chapter.id);
              const isLast = state.lastChapterId === chapter.id;
              return (
                <div
                  key={chapter.id}
                  onClick={() => onOpenChapter(chapter.id)}
                  className={`group flex cursor-pointer items-center gap-3 px-4 py-3.5 transition ${
                    idx !== CHAPTERS.length - 1 ? 'border-b border-[var(--border)]' : ''
                  } ${
                    isLast
                      ? 'bg-[var(--accent-soft)]/50 hover:bg-[var(--accent-soft)]'
                      : 'hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {/* Check toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleComplete(chapter.id);
                    }}
                    className="shrink-0 text-[var(--ink-muted)] hover:text-[var(--success)]"
                    title={p.completed ? 'ทำเครื่องหมายว่ายังไม่จบ' : 'ทำเครื่องหมายว่าเรียนจบแล้ว'}
                  >
                    {p.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-[var(--success)]" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  {/* Code badge */}
                  <span
                    className={`w-11 shrink-0 rounded-md py-0.5 text-center text-xs font-semibold tabular-nums ${
                      chapter.isReview
                        ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--accent)]'
                    }`}
                  >
                    {chapter.code}
                  </span>

                  {/* Title & Thai summary (Gmail subject + snippet feel) */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span
                        className={`font-display text-sm font-semibold ${
                          p.completed
                            ? 'text-[var(--ink-muted)] line-through decoration-[var(--border-strong)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {chapter.titleLu}
                      </span>
                      <span className="font-thai text-sm font-medium text-[var(--ink-secondary)]">
                        — {chapter.titleTh}
                      </span>
                    </div>
                    <p className="font-thai mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                      {chapter.summaryTh}
                    </p>
                  </div>

                  {/* Right metadata */}
                  <div className="hidden shrink-0 items-center gap-3 sm:flex">
                    <span className="flex items-center gap-1 text-xs tabular-nums text-[var(--ink-muted)]">
                      <Headphones className="h-3.5 w-3.5" />
                      {chapter.audioRange}
                    </span>
                    <span className="w-16 text-right text-xs tabular-nums text-[var(--ink-muted)]">
                      {p.lastPage > 1 ? `หน้า ${p.lastPage}` : `~${chapter.estimatedMinutes} น.`}
                    </span>
                    <a
                      href={chapter.sdlUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-md p-1.5 text-[var(--ink-muted)] opacity-60 transition hover:bg-[var(--bg-surface)] hover:text-[var(--accent)] group-hover:opacity-100"
                      title="เปิดหน้าบทนี้บน sdl.inll.lu"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quiet self-study workflow tip */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-canvas)] px-5 py-4">
          <p className="font-thai text-xs font-semibold text-[var(--accent)]">
            ลำดับแนะนำสำหรับเรียนเองจากหนังสือภาษาลักเซมเบิร์กล้วน
          </p>
          <div className="font-thai mt-2 grid grid-cols-1 gap-2 text-xs text-[var(--ink-secondary)] sm:grid-cols-4">
            <div>1. เปิดดูคำศัพท์และคำสั่งโจทย์ก่อนเริ่ม</div>
            <div>2. เปิด PDF คู่เสียง ปรับความเร็ว 0.75x</div>
            <div>3. เจอคำไม่รู้ กด “+ เพิ่มคำศัพท์” เก็บไว้</div>
            <div>4. เช็กเฉลย (Léisungen) บน sdl.inll.lu</div>
          </div>
        </section>
      </div>
    </div>
  );
};
