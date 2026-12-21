import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Plus,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Volume2,
  BookOpen,
} from 'lucide-react';
import type { Chapter, ChapterProgress, VocabItem } from '../types';
import { GRAMMAR_POINTS } from '../data/a1/grammar';
import { PdfPane } from './PdfPane';
import { AudioBar } from './AudioBar';

type CompanionTab = 'vocab' | 'grammar' | 'notes' | 'links';

interface ChapterWorkspaceProps {
  chapter: Chapter;
  progress: ChapterProgress;
  chapterVocab: VocabItem[];
  pdfFile: File | null;
  audioFile: File | null;
  onSelectPdf: (file: File | null) => void;
  onSelectAudio: (file: File | null) => void;
  onPageChange: (page: number) => void;
  onNoteChange: (note: string) => void;
  onToggleComplete: () => void;
  onOpenAddVocab: () => void;
  onOpenInstructions: () => void;
}

export const ChapterWorkspace: React.FC<ChapterWorkspaceProps> = ({
  chapter,
  progress,
  chapterVocab,
  pdfFile,
  audioFile,
  onSelectPdf,
  onSelectAudio,
  onPageChange,
  onNoteChange,
  onToggleComplete,
  onOpenAddVocab,
  onOpenInstructions,
}) => {
  const [tab, setTab] = useState<CompanionTab>('vocab');
  const [vocabFilter, setVocabFilter] = useState('');
  const [showCompanion, setShowCompanion] = useState(true);
  const [splitPercent, setSplitPercent] = useState(56);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const chapterGrammar = useMemo(
    () => GRAMMAR_POINTS.filter((g) => g.chapterId === chapter.id),
    [chapter.id]
  );

  const filteredVocab = useMemo(() => {
    const q = vocabFilter.trim().toLowerCase();
    if (!q) return chapterVocab;
    return chapterVocab.filter(
      (v) =>
        v.lu.toLowerCase().includes(q) ||
        v.th.toLowerCase().includes(q) ||
        (v.en ?? '').toLowerCase().includes(q)
    );
  }, [chapterVocab, vocabFilter]);

  const startResize = () => {
    draggingRef.current = true;
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const next = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.min(76, Math.max(32, next)));
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Chapter sub-header toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg-surface)] px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${
              chapter.isReview
                ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                : 'bg-[var(--accent-soft)] text-[var(--accent)]'
            }`}
          >
            {chapter.code}
          </span>
          <h1 className="font-display truncate text-lg font-semibold text-[var(--ink-primary)]">
            {chapter.titleLu}
          </h1>
          <span className="font-thai hidden truncate text-sm text-[var(--ink-muted)] md:inline">
            — {chapter.titleTh}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={onOpenInstructions}
            className="hidden items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] sm:flex"
            title="เปิดพจนานุกรมคำสั่งโจทย์ (?)"
          >
            <BookOpen className="h-3.5 w-3.5" />
            คำสั่งโจทย์
          </button>

          <button
            onClick={onToggleComplete}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
              progress.completed
                ? 'border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)]'
                : 'border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {progress.completed ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Circle className="h-3.5 w-3.5" />
            )}
            <span className="font-thai">
              {progress.completed ? 'เรียนจบแล้ว' : 'ทำเครื่องหมายว่าจบ'}
            </span>
          </button>

          <button
            onClick={() => setShowCompanion((s) => !s)}
            className="rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title={showCompanion ? 'ซ่อนแผงคู่มือ' : 'แสดงแผงคู่มือ'}
          >
            {showCompanion ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main Split-Pane Desk */}
      <div
        ref={containerRef}
        className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row"
      >
        {/* Left: Local PDF Reader */}
        <div
          className="min-h-[320px] min-w-0 flex-1 overflow-hidden"
          style={showCompanion ? { flexBasis: `${splitPercent}%` } : { flexBasis: '100%' }}
        >
          <PdfPane
            chapterTitle={chapter.titleLu}
            pdfFile={pdfFile}
            onSelectFile={onSelectPdf}
            initialPage={progress.lastPage || 1}
            onPageChange={onPageChange}
          />
        </div>

        {/* Resizable divider (desktop) */}
        {showCompanion && (
          <div
            onMouseDown={startResize}
            className="hidden w-1.5 shrink-0 cursor-col-resize border-x border-[var(--border)] bg-[var(--bg-chrome)] transition hover:bg-[var(--accent)]/30 lg:block"
            title="ลากเพื่อปรับความกว้าง"
          />
        )}

        {/* Right: Thai Study Companion Panel */}
        {showCompanion && (
          <div
            className="flex min-h-0 flex-col border-t border-[var(--border)] bg-[var(--bg-surface)] lg:w-[420px] lg:shrink-0 lg:border-t-0 xl:w-[460px]"
          >
            {/* Tabs */}
            <div className="flex shrink-0 border-b border-[var(--border)] px-2 pt-1">
              {(
                [
                  { id: 'vocab', label: `คำศัพท์ (${chapterVocab.length})` },
                  { id: 'grammar', label: 'ไวยากรณ์' },
                  { id: 'notes', label: 'โน้ต' },
                  { id: 'links', label: 'sdl.inll.lu' },
                ] as Array<{ id: CompanionTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`font-thai relative px-3 py-2.5 text-xs font-medium transition ${
                    tab === t.id
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {t.label}
                  {tab === t.id && (
                    <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[var(--accent)]" />
                  )}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {tab === 'vocab' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5">
                      <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      <input
                        value={vocabFilter}
                        onChange={(e) => setVocabFilter(e.target.value)}
                        placeholder="ค้นหาคำศัพท์ในบทนี้..."
                        className="w-full bg-transparent text-xs focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={onOpenAddVocab}
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      เพิ่มคำ
                    </button>
                  </div>

                  {filteredVocab.length === 0 ? (
                    <p className="font-thai py-8 text-center text-xs text-[var(--ink-muted)]">
                      ยังไม่มีคำศัพท์ที่ตรงกับการค้นหา กด “เพิ่มคำ” เพื่อจดคำจากในหนังสือได้เลยครับ
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredVocab.map((v) => (
                        <div
                          key={v.id}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-1.5">
                              {v.article && (
                                <span className="text-xs font-medium text-[var(--accent)]">
                                  {v.article}
                                </span>
                              )}
                              <span className="font-display text-base font-semibold text-[var(--ink-primary)]">
                                {v.lu}
                              </span>
                              {v.gender && (
                                <span className="rounded bg-[var(--bg-subtle)] px-1 text-[10px] font-medium uppercase text-[var(--ink-muted)]">
                                  {v.gender}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[var(--ink-muted)]">
                              {v.pronunciationTh}
                            </span>
                          </div>
                          <p className="font-thai mt-0.5 text-sm font-medium text-[var(--ink-secondary)]">
                            {v.th}
                            {v.en && (
                              <span className="ml-1.5 font-latin text-xs font-normal text-[var(--ink-muted)]">
                                ({v.en})
                              </span>
                            )}
                          </p>
                          {v.exampleLu && (
                            <p className="mt-1.5 border-l-2 border-[var(--border-strong)] pl-2.5 text-xs text-[var(--ink-muted)]">
                              <span className="font-medium text-[var(--ink-secondary)]">
                                {v.exampleLu}
                              </span>
                              {v.exampleTh && (
                                <span className="font-thai block">{v.exampleTh}</span>
                              )}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'grammar' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-3.5">
                    <p className="font-thai text-xs font-semibold text-[var(--accent)]">
                      หัวข้อที่เรียนใน {chapter.titleLu}
                    </p>
                    <ul className="font-thai mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--ink-secondary)]">
                      {chapter.topicsTh.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>

                  {chapterGrammar.map((g) => (
                    <article
                      key={g.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4"
                    >
                      {g.titleLu && (
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                          {g.titleLu}
                        </p>
                      )}
                      <h3 className="font-thai mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                        {g.titleTh}
                      </h3>
                      <p className="font-thai mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {g.explanationTh}
                      </p>
                      {g.bullets && (
                        <ul className="font-thai mt-2.5 space-y-1 rounded-lg bg-[var(--bg-canvas)] p-3 text-xs text-[var(--ink-primary)]">
                          {g.bullets.map((b) => (
                            <li key={b} className="leading-relaxed">
                              • {b}
                            </li>
                          ))}
                        </ul>
                      )}
                      {g.examples.length > 0 && (
                        <div className="mt-3 space-y-1.5 border-t border-[var(--border)] pt-2.5">
                          {g.examples.map((ex) => (
                            <div key={ex.lu} className="text-xs">
                              <span className="font-display font-semibold text-[var(--ink-primary)]">
                                {ex.lu}
                              </span>
                              <span className="font-thai ml-2 text-[var(--ink-secondary)]">
                                — {ex.th}
                              </span>
                              {ex.note && (
                                <span className="font-thai ml-1 text-[11px] text-[var(--accent)]">
                                  ({ex.note})
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}

              {tab === 'notes' && (
                <div className="flex h-full flex-col">
                  <label className="font-thai mb-2 text-xs font-medium text-[var(--ink-secondary)]">
                    โน้ตส่วนตัวของ {chapter.titleLu} (บันทึกอัตโนมัติในเบราว์เซอร์)
                  </label>
                  <textarea
                    value={progress.note}
                    onChange={(e) => onNoteChange(e.target.value)}
                    placeholder={`จดคำแปลหน้าหนังสือ, ประโยคที่ฟังไม่ออก, หรือคำถามที่อยากทบทวนของ ${chapter.titleLu}...`}
                    className="font-thai min-h-[260px] flex-1 resize-none rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-3.5 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}

              {tab === 'links' && (
                <div className="space-y-3">
                  <p className="font-thai text-xs text-[var(--ink-secondary)]">
                    เปิดสื่อประกอบอย่างเป็นทางการของบทนี้บนเว็บ{' '}
                    <span className="font-medium">sdl.inll.lu</span> (ไฟล์เสียง, สื่อเสริม, เฉลยแบบฝึกหัด):
                  </p>
                  <a
                    href={chapter.sdlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-4 transition hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="flex items-center gap-3">
                      <Volume2 className="h-5 w-5 text-[var(--accent)]" />
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                          {chapter.titleLu} — Audio, Zousazmaterial & Léisungen
                        </p>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {chapter.audioRange} · เปิดในแท็บใหม่
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-[var(--ink-muted)]" />
                  </a>

                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 p-3.5 text-xs text-[var(--ink-muted)]">
                    <p className="font-thai">
                      เพื่อเคารพลิขสิทธิ์ของ INLL เว็บนี้จะไม่เก็บหรือเผยแพร่ไฟล์ PDF / Audio ของหนังสือไว้บนเซิร์ฟเวอร์
                      คุณสามารถเปิดไฟล์ส่วนตัวจากเครื่องของคุณผ่านแท็บ PDF และแถบ Audio ด้านล่างได้ทันทีครับ
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Docked Audio Bar */}
      <AudioBar
        chapterTitle={chapter.titleLu}
        audioRange={chapter.audioRange}
        sdlUrl={chapter.sdlUrl}
        audioFile={audioFile}
        onSelectAudio={onSelectAudio}
      />
    </div>
  );
};
