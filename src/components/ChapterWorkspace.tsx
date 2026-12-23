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
  Copy,
  Check,
} from 'lucide-react';
import type { Chapter, ChapterProgress, VocabItem } from '../types';
import { GRAMMAR_POINTS } from '../data/a1/grammar';
import { getLodUrl } from '../utils/tts';
import { playFlip, playSelect, playToggle } from '../utils/sfx';
import { PdfPane } from './PdfPane';
import { AudioBar } from './AudioBar';
import { SpeakButton } from './SpeakButton';
import { AbbrHint } from './AbbrHint';
import { VocabDetailModal } from './VocabDetailModal';

type CompanionTab = 'vocab' | 'grammar' | 'notes' | 'links';

const ACCENTS = ['ë', 'é', 'ä', '’', 'Ë', 'É', 'Ä'];

interface ChapterWorkspaceProps {
  chapter: Chapter;
  progress: ChapterProgress;
  chapterVocab: VocabItem[];
  pdfFile: File | null;
  audioPlaylist: File[];
  onSelectPdf: (file: File | null) => void;
  onSelectAudioPlaylist: (files: File[]) => void;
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
  audioPlaylist,
  onSelectPdf,
  onSelectAudioPlaylist,
  onPageChange,
  onNoteChange,
  onToggleComplete,
  onOpenAddVocab,
  onOpenInstructions,
}) => {
  const [tab, setTab] = useState<CompanionTab>('vocab');
  const [vocabFilter, setVocabFilter] = useState('');
  const [showCompanion, setShowCompanion] = useState(true);
  const [mobilePane, setMobilePane] = useState<'pdf' | 'companion'>('companion');
  const [splitPercent, setSplitPercent] = useState(65);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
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
        v.en.toLowerCase().includes(q)
    );
  }, [chapterVocab, vocabFilter]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const startResize = () => {
    draggingRef.current = true;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const next = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.min(78, Math.max(30, next)));
    };
    const onUp = () => {
      draggingRef.current = false;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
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
          <AbbrHint
            term={chapter.isReview ? 'wk' : 'k'}
            label={chapter.code}
            className={`shrink-0 rounded-md px-1 ${
              chapter.isReview
                ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                : 'bg-[var(--accent-soft)] text-[var(--accent)]'
            }`}
          />
          <h1 className="font-display truncate text-lg font-semibold text-[var(--ink-primary)]">
            {chapter.titleLu}
          </h1>
          <span className="hidden truncate text-sm text-[var(--ink-muted)] md:inline">
            — {chapter.titleEn}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={onOpenInstructions}
            className="hidden items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] sm:flex"
            title="Open Instruction Decoder (?)"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Commands
          </button>

          <button
            onClick={() => {
              playToggle();
              onToggleComplete();
            }}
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
            <span>{progress.completed ? 'Completed' : 'Mark done'}</span>
          </button>

          <button
            onClick={() => {
              playSelect();
              setShowCompanion((s) => !s);
            }}
            className="hidden rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] lg:inline-flex"
            title={showCompanion ? 'Hide companion panel' : 'Show companion panel'}
          >
            {showCompanion ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile PDF / Companion Switcher */}
      <div className="flex shrink-0 items-center gap-1 border-b border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => {
            playSelect();
            setMobilePane('companion');
          }}
          className={`flex-1 rounded-full py-1.5 text-xs font-medium transition ${
            mobilePane === 'companion'
              ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          Study Companion
        </button>
        <button
          type="button"
          onClick={() => {
            playSelect();
            setMobilePane('pdf');
          }}
          className={`flex-1 rounded-full py-1.5 text-xs font-medium transition ${
            mobilePane === 'pdf'
              ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          PDF Book
        </button>
      </div>

      {/* Main Split-Pane Desk */}
      <div
        ref={containerRef}
        className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row"
      >
        {/* Left: Local PDF Reader */}
        <div
          className={`min-h-0 min-w-0 flex-1 overflow-hidden lg:block lg:flex-none ${
            mobilePane === 'pdf' ? 'block' : 'hidden'
          }`}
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
            className="hidden w-1.5 shrink-0 cursor-col-resize border-x border-[var(--border)] bg-[var(--bg-chrome)] transition hover:bg-[var(--accent)]/40 lg:block"
            title="Drag to resize panes"
          />
        )}

        {/* Right: English Study Companion Panel */}
        {showCompanion && (
          <div
            className={`min-h-0 min-w-0 flex-1 flex-col bg-[var(--bg-surface)] lg:flex ${
              mobilePane === 'companion' ? 'flex' : 'hidden'
            }`}
          >
            {/* Tabs */}
            <div className="flex shrink-0 border-b border-[var(--border)] px-2 pt-1">
              {(
                [
                  { id: 'vocab', label: `Vocab (${chapterVocab.length})` },
                  { id: 'grammar', label: 'Grammar' },
                  { id: 'notes', label: 'Notes' },
                  { id: 'links', label: 'sdl.inll.lu' },
                ] as Array<{ id: CompanionTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    playSelect();
                    setTab(t.id);
                  }}
                  className={`relative px-3 py-2.5 text-xs font-medium transition ${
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
                        placeholder="Filter vocabulary..."
                        className="w-full bg-transparent text-xs focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={onOpenAddVocab}
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  {filteredVocab.length === 0 ? (
                    <p className="py-8 text-center text-xs text-[var(--ink-muted)]">
                      No matching words yet. Click “Add” to save words from your book.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--border)]">
                      {filteredVocab.map((v) => {
                        const displayWord = v.article ? `${v.article} ${v.lu}` : v.lu;
                        return (
                          <div
                            key={v.id}
                            onClick={() => {
                              playFlip();
                              setDetailId(v.id);
                            }}
                            className="cursor-pointer rounded-lg px-2 py-3 transition first:pt-1.5 hover:bg-[var(--bg-subtle)]/60"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1">
                                {v.article && (
                                  <span className="text-xs font-medium text-[var(--accent)]">
                                    {v.article}
                                  </span>
                                )}
                                <span className="font-display text-base font-semibold text-[var(--ink-primary)]">
                                  {v.lu}
                                </span>
                                {v.gender && (
                                  <AbbrHint
                                    term={v.gender}
                                    className="rounded bg-[var(--bg-subtle)]"
                                  />
                                )}
                                <SpeakButton text={displayWord} />
                              </div>

                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopy(v.id, displayWord);
                                  }}
                                  className="rounded-full p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent)]"
                                  title="Copy word"
                                >
                                  {copiedId === v.id ? (
                                    <Check className="h-3 w-3 text-[var(--success)]" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                                <a
                                  href={getLodUrl(v.lu)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                                  title="Open in LOD.lu (official Luxembourgish dictionary with native audio)"
                                >
                                  LOD
                                </a>
                              </div>
                            </div>

                            <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-2">
                              <p className="text-sm font-medium text-[var(--ink-secondary)]">
                                {v.en}
                              </p>
                              {v.ipa && (
                                <span className="text-[11px] text-[var(--ink-muted)]">
                                  {v.ipa}
                                </span>
                              )}
                            </div>

                            {v.exampleLu && (
                              <div className="mt-1.5 flex items-start justify-between gap-2 pl-2.5 border-l-2 border-[var(--border)] text-xs text-[var(--ink-muted)]">
                                <div>
                                  <span className="font-medium text-[var(--ink-secondary)]">
                                    {v.exampleLu}
                                  </span>
                                  {v.exampleEn && (
                                    <span className="block">{v.exampleEn}</span>
                                  )}
                                </div>
                                <SpeakButton text={v.exampleLu} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {tab === 'grammar' && (
                <div className="divide-y divide-[var(--border)]">
                  <div className="pb-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
                      Topics covered in {chapter.titleLu}
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--ink-secondary)]">
                      {chapter.topicsEn.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>

                  {chapterGrammar.map((g) => (
                    <article key={g.id} className="py-5">
                      {g.titleLu && (
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                          {g.titleLu}
                        </p>
                      )}
                      <h3 className="mt-0.5 flex flex-wrap items-center gap-1 text-sm font-semibold text-[var(--ink-primary)]">
                        <span>{g.titleEn}</span>
                        {g.id === 'g-k4-separable-verbs' && (
                          <AbbrHint term="v2" label="V2" />
                        )}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {g.explanationEn}
                      </p>
                      {g.bullets && (
                        <ul className="mt-2.5 space-y-1 border-l-2 border-[var(--border-strong)] pl-3 text-xs text-[var(--ink-primary)]">
                          {g.bullets.map((b) => (
                            <li key={b} className="leading-relaxed">
                              {b}
                            </li>
                          ))}
                        </ul>
                      )}
                      {g.examples.length > 0 && (
                        <div className="mt-3 space-y-1.5">
                          {g.examples.map((ex) => (
                            <div
                              key={ex.lu}
                              className="flex items-start justify-between gap-2 text-xs"
                            >
                              <div>
                                <span className="font-display font-semibold text-[var(--ink-primary)]">
                                  {ex.lu}
                                </span>
                                <span className="ml-2 text-[var(--ink-secondary)]">
                                  — {ex.en}
                                </span>
                                {ex.note && (
                                  <span className="ml-1 text-[11px] text-[var(--accent)]">
                                    ({ex.note})
                                  </span>
                                )}
                              </div>
                              <SpeakButton text={ex.lu} />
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
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-[var(--ink-secondary)]">
                      Notes for {chapter.titleLu} (auto-saved)
                    </label>
                    <div className="flex items-center gap-1">
                      {ACCENTS.slice(0, 4).map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => onNoteChange(progress.note + ch)}
                          className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                          title={`Insert ${ch}`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={progress.note}
                    onChange={(e) => onNoteChange(e.target.value)}
                    placeholder={`Write translations, tricky phrases, or questions from ${chapter.titleLu}...`}
                    className="min-h-[260px] flex-1 resize-none rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-3.5 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}

              {tab === 'links' && (
                <div className="space-y-3">
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Official companion media on <span className="font-medium">sdl.inll.lu</span> (audio files, supplementary materials, and answer keys):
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
                          {chapter.audioRange} · Opens in new tab
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-[var(--ink-muted)]" />
                  </a>

                  <a
                    href="https://lod.lu/en/"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-4 transition hover:bg-[var(--bg-subtle)]"
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen className="h-5 w-5 text-[var(--accent)]" />
                      <div>
                        <p className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                          LOD.lu — Official Luxembourgish Dictionary
                        </p>
                        <p className="text-xs text-[var(--ink-muted)]">
                          Native speaker audio & English definitions
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-[var(--ink-muted)]" />
                  </a>

                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 p-3.5 text-xs text-[var(--ink-muted)]">
                    <p>
                      To respect INLL copyright, this app does not host or download textbook PDFs or audio files automatically. Load your own local copies directly in the PDF pane and Audio bar below.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Docked Audio Bar with multi-file playlist */}
      <AudioBar
        chapterTitle={chapter.titleLu}
        audioRange={chapter.audioRange}
        sdlUrl={chapter.sdlUrl}
        playlist={audioPlaylist}
        onSelectPlaylist={onSelectAudioPlaylist}
      />

      <VocabDetailModal
        item={detailId ? filteredVocab.find((v) => v.id === detailId) ?? null : null}
        onClose={() => setDetailId(null)}
        onPrev={
          filteredVocab.length > 1 && detailId
            ? () => {
                const idx = filteredVocab.findIndex((v) => v.id === detailId);
                if (idx >= 0) {
                  setDetailId(
                    filteredVocab[(idx - 1 + filteredVocab.length) % filteredVocab.length].id
                  );
                }
              }
            : undefined
        }
        onNext={
          filteredVocab.length > 1 && detailId
            ? () => {
                const idx = filteredVocab.findIndex((v) => v.id === detailId);
                if (idx >= 0) {
                  setDetailId(filteredVocab[(idx + 1) % filteredVocab.length].id);
                }
              }
            : undefined
        }
      />
    </div>
  );
};
