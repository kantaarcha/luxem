import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Menu,
  Search,
  Plus,
  Inbox,
  Layers,
  BookOpen,
  FileType2,
  CheckCircle2,
  Circle,
  Download,
  Upload,
  HelpCircle,
  StickyNote,
  Sun,
  Moon,
  BookMarked,
  ExternalLink,
  X,
} from 'lucide-react';
import { CHAPTERS, SDL_LINKS } from './data/a1/chapters';
import { BUILTIN_VOCAB } from './data/a1/vocab';
import { INSTRUCTIONS } from './data/a1/instructions';
import type { FlashcardRating, NavSection, StudyState, ThemeMode, VocabItem } from './types';
import {
  exportStudyBackup,
  getChapterProgress,
  importStudyBackup,
  loadStudyState,
  saveStudyState,
} from './utils/storage';
import { HomeOverview } from './components/HomeOverview';
import { ChapterWorkspace } from './components/ChapterWorkspace';
import { VocabView } from './components/VocabView';
import { InstructionsView, OrthografieView } from './components/ReferenceViews';
import { InstructionDrawer } from './components/InstructionDrawer';
import { AddVocabModal } from './components/AddVocabModal';

export default function App() {
  const [state, setState] = useState<StudyState>(() => loadStudyState());
  const [section, setSection] = useState<NavSection>('overview');
  const [activeChapterId, setActiveChapterId] = useState<string>(
    () => loadStudyState().lastChapterId || 'kapitel-1'
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [instructionDrawerOpen, setInstructionDrawerOpen] = useState(false);
  const [addVocabOpen, setAddVocabOpen] = useState(false);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);

  // Ephemeral local media files (never uploaded, never persisted in localStorage)
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [audioFiles, setAudioFiles] = useState<Record<string, File | null>>({});

  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Persist state changes
  useEffect(() => {
    saveStudyState(state);
  }, [state]);

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  // Global '?' shortcut to toggle Instruction Decoder
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setInstructionDrawerOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const allVocab = useMemo(
    () => [...state.customVocab, ...BUILTIN_VOCAB],
    [state.customVocab]
  );

  const activeChapter = useMemo(
    () => CHAPTERS.find((c) => c.id === activeChapterId) ?? CHAPTERS[0],
    [activeChapterId]
  );

  const chapterVocab = useMemo(
    () => allVocab.filter((v) => v.chapterId === activeChapter.id),
    [allVocab, activeChapter.id]
  );

  // Global live search (Gmail-style dropdown)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const chapters = CHAPTERS.filter(
      (c) =>
        c.titleLu.toLowerCase().includes(q) ||
        c.titleTh.toLowerCase().includes(q) ||
        c.summaryTh.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    ).slice(0, 4);
    const vocab = allVocab
      .filter(
        (v) =>
          v.lu.toLowerCase().includes(q) ||
          v.th.toLowerCase().includes(q) ||
          (v.en ?? '').toLowerCase().includes(q)
      )
      .slice(0, 5);
    const instructions = INSTRUCTIONS.filter(
      (i) => i.lu.toLowerCase().includes(q) || i.th.toLowerCase().includes(q)
    ).slice(0, 3);
    return { chapters, vocab, instructions };
  }, [searchQuery, allVocab]);

  const openChapter = (chapterId: string) => {
    setActiveChapterId(chapterId);
    setSection('chapter');
    setState((prev) => ({ ...prev, lastChapterId: chapterId }));
  };

  const toggleChapterComplete = (chapterId: string) => {
    setState((prev) => {
      const current = getChapterProgress(prev, chapterId);
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [chapterId]: {
            ...current,
            completed: !current.completed,
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const updatePage = (chapterId: string, page: number) => {
    setState((prev) => {
      const current = getChapterProgress(prev, chapterId);
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [chapterId]: {
            ...current,
            lastPage: page,
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const updateNote = (chapterId: string, note: string) => {
    setState((prev) => {
      const current = getChapterProgress(prev, chapterId);
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [chapterId]: {
            ...current,
            note,
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const addCustomVocab = (item: VocabItem) => {
    setState((prev) => ({
      ...prev,
      customVocab: [item, ...prev.customVocab],
    }));
  };

  const deleteCustomVocab = (id: string) => {
    setState((prev) => ({
      ...prev,
      customVocab: prev.customVocab.filter((v) => v.id !== id),
    }));
  };

  const rateFlashcard = (vocabId: string, rating: FlashcardRating) => {
    setState((prev) => ({
      ...prev,
      flashcardRatings: {
        ...prev.flashcardRatings,
        [vocabId]: { rating, updatedAt: Date.now() },
      },
    }));
  };

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'sepia', 'dark'];
    const next = order[(order.indexOf(state.theme) + 1) % order.length];
    setState((prev) => ({ ...prev, theme: next }));
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importStudyBackup(file);
      setState(imported);
    } catch {
      alert('ไม่สามารถนำเข้าไฟล์สำรองได้ กรุณาตรวจสอบไฟล์ JSON');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-chrome)] text-[var(--ink-primary)]">
      <input
        ref={backupInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportBackup}
      />

      {/* Top App Bar (Google Workspace / Gmail style) */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-3">
        {/* Left: Menu + Brand */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title="ซ่อน/แสดงแถบเมนู"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            onClick={() => setSection('overview')}
            className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-left"
          >
            <span className="font-display text-xl font-bold tracking-tight text-[var(--accent)]">
              Luxem
            </span>
            <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[var(--accent)]">
              A1
            </span>
            <span className="hidden text-[10px] font-medium text-[var(--ink-muted)] sm:inline">
              v1.0
            </span>
          </button>
        </div>

        {/* Center: Gmail-style Global Search */}
        <div className="relative flex-1 max-w-xl">
          <div
            className={`flex items-center gap-2.5 rounded-full border px-4 py-2 transition ${
              searchFocused
                ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-sm'
                : 'border-transparent bg-[var(--bg-surface)]/80 hover:bg-[var(--bg-surface)]'
            }`}
          >
            <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
            <input
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาบทเรียน, คำศัพท์, หรือคำสั่งในหนังสือ..."
              className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchFocused && searchResults && (
            <div className="absolute inset-x-0 top-12 z-40 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-lg">
              {searchResults.chapters.length === 0 &&
              searchResults.vocab.length === 0 &&
              searchResults.instructions.length === 0 ? (
                <p className="font-thai px-4 py-4 text-center text-xs text-[var(--ink-muted)]">
                  ไม่พบผลลัพธ์สำหรับ “{searchQuery}”
                </p>
              ) : (
                <div className="max-h-80 overflow-y-auto p-2 space-y-2">
                  {searchResults.chapters.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        บทเรียน
                      </p>
                      {searchResults.chapters.map((c) => (
                        <button
                          key={c.id}
                          onMouseDown={() => {
                            openChapter(c.id);
                            setSearchQuery('');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-[var(--bg-subtle)]"
                        >
                          <span className="text-xs font-semibold text-[var(--accent)]">
                            {c.code}
                          </span>
                          <span className="font-display font-medium">{c.titleLu}</span>
                          <span className="font-thai truncate text-xs text-[var(--ink-muted)]">
                            {c.titleTh}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.vocab.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        คำศัพท์
                      </p>
                      {searchResults.vocab.map((v) => (
                        <button
                          key={v.id}
                          onMouseDown={() => {
                            openChapter(v.chapterId);
                            setSearchQuery('');
                          }}
                          className="flex w-full items-baseline justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-[var(--bg-subtle)]"
                        >
                          <span className="font-display font-semibold">{v.lu}</span>
                          <span className="font-thai truncate text-xs text-[var(--ink-secondary)]">
                            {v.th}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.instructions.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        คำสั่งในหนังสือ
                      </p>
                      {searchResults.instructions.map((i) => (
                        <button
                          key={i.lu}
                          onMouseDown={() => {
                            setSection('instructions');
                            setSearchQuery('');
                          }}
                          className="flex w-full items-baseline justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-[var(--bg-subtle)]"
                        >
                          <span className="font-display font-semibold">{i.lu}</span>
                          <span className="font-thai text-xs text-[var(--ink-secondary)]">
                            {i.th}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Quick utilities */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={cycleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title={`เปลี่ยนธีม (ปัจจุบัน: ${state.theme})`}
          >
            {state.theme === 'dark' ? (
              <Moon className="h-4 w-4" />
            ) : state.theme === 'sepia' ? (
              <BookMarked className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          <button
            onClick={() => exportStudyBackup(state)}
            className="hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] sm:flex"
            title="สำรองข้อมูลโน้ตและคำศัพท์ (Export JSON)"
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            onClick={() => backupInputRef.current?.click()}
            className="hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] sm:flex"
            title="นำเข้าข้อมูลสำรอง (Import JSON)"
          >
            <Upload className="h-4 w-4" />
          </button>

          <button
            onClick={() => setInstructionDrawerOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title="พจนานุกรมคำสั่งโจทย์ (?)"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="flex min-h-0 flex-1 overflow-hidden px-2 pb-2 gap-2">
        {/* Left Navigation Sidebar (Gmail-inspired) */}
        {sidebarOpen && (
          <aside className="flex w-60 shrink-0 flex-col overflow-y-auto px-1 py-1">
            {/* Primary Compose-style button */}
            <button
              onClick={() => setAddVocabOpen(true)}
              className="font-thai mb-3 flex items-center gap-2.5 self-start rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)] shadow-xs transition hover:shadow-md"
            >
              <Plus className="h-4 w-4 text-[var(--accent)]" />
              เพิ่มคำศัพท์
            </button>

            {/* Primary Nav */}
            <nav className="space-y-0.5">
              <button
                onClick={() => setSection('overview')}
                className={`font-thai flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'overview'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Inbox className="h-4 w-4 shrink-0" />
                ภาพรวมบทเรียน
              </button>

              <button
                onClick={() => setSection('vocab')}
                className={`font-thai flex w-full items-center justify-between gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'vocab'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Layers className="h-4 w-4 shrink-0" />
                  คำศัพท์ & การ์ด
                </span>
                <span className="text-xs tabular-nums opacity-70">{allVocab.length}</span>
              </button>

              <button
                onClick={() => setSection('instructions')}
                className={`font-thai flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'instructions'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                คำสั่งในหนังสือ
              </button>

              <button
                onClick={() => setSection('orthografie')}
                className={`font-thai flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'orthografie'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <FileType2 className="h-4 w-4 shrink-0" />
                Orthografie 2020
              </button>
            </nav>

            {/* Chapters label */}
            <div className="mt-5 mb-1.5 flex items-center justify-between px-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Niveau A1
              </span>
              <a
                href={SDL_LINKS.a1Home}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-medium text-[var(--accent)] hover:underline"
              >
                sdl.inll.lu
              </a>
            </div>

            <div className="space-y-0.5 flex-1">
              {CHAPTERS.map((ch) => {
                const isActive = section === 'chapter' && activeChapterId === ch.id;
                const p = getChapterProgress(state, ch.id);
                return (
                  <button
                    key={ch.id}
                    onClick={() => openChapter(ch.id)}
                    className={`flex w-full items-center gap-2.5 rounded-full px-3.5 py-1.5 text-left text-xs transition ${
                      isActive
                        ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {p.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 opacity-40" />
                    )}
                    <span className="w-7 shrink-0 font-semibold tabular-nums opacity-80">
                      {ch.code}
                    </span>
                    <span className="font-thai truncate">{ch.titleTh}</span>
                  </button>
                );
              })}
            </div>

            {/* Footer reference link */}
            <a
              href={SDL_LINKS.home}
              target="_blank"
              rel="noreferrer"
              className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]/70 px-3 py-2 text-[11px] text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">INLL · sdl.inll.lu</span>
            </a>
          </aside>
        )}

        {/* Main Rounded Content Sheet */}
        <main className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-xs">
          {section === 'overview' && (
            <HomeOverview
              state={state}
              allVocab={allVocab}
              onOpenChapter={openChapter}
              onToggleComplete={toggleChapterComplete}
              onOpenVocab={() => setSection('vocab')}
              onOpenInstructions={() => setSection('instructions')}
            />
          )}

          {section === 'chapter' && (
            <ChapterWorkspace
              chapter={activeChapter}
              progress={getChapterProgress(state, activeChapter.id)}
              chapterVocab={chapterVocab}
              pdfFile={pdfFile}
              audioFile={audioFiles[activeChapter.id] ?? null}
              onSelectPdf={setPdfFile}
              onSelectAudio={(file) =>
                setAudioFiles((prev) => ({ ...prev, [activeChapter.id]: file }))
              }
              onPageChange={(page) => updatePage(activeChapter.id, page)}
              onNoteChange={(note) => updateNote(activeChapter.id, note)}
              onToggleComplete={() => toggleChapterComplete(activeChapter.id)}
              onOpenAddVocab={() => setAddVocabOpen(true)}
              onOpenInstructions={() => setInstructionDrawerOpen(true)}
            />
          )}

          {section === 'vocab' && (
            <VocabView
              allVocab={allVocab}
              ratings={state.flashcardRatings}
              onRate={rateFlashcard}
              onDeleteCustom={deleteCustomVocab}
              onOpenAddVocab={() => setAddVocabOpen(true)}
            />
          )}

          {section === 'instructions' && <InstructionsView />}
          {section === 'orthografie' && <OrthografieView />}
        </main>

        {/* Quick Scratchpad panel (when toggled from right rail) */}
        {scratchpadOpen && (
          <aside className="hidden w-72 shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-xs xl:flex">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
              <span className="font-thai text-xs font-semibold text-[var(--ink-primary)]">
                กระดาษทดเร็ว (Scratchpad)
              </span>
              <button
                onClick={() => setScratchpadOpen(false)}
                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              value={state.quickScratchpad}
              onChange={(e) =>
                setState((prev) => ({ ...prev, quickScratchpad: e.target.value }))
              }
              placeholder="จดคำศัพท์หรือประโยคที่เจอระหว่างเรียน..."
              className="font-thai flex-1 resize-none bg-transparent p-3.5 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
          </aside>
        )}

        {/* Slim Google Workspace-style Right Utility Rail */}
        <aside className="hidden w-11 shrink-0 flex-col items-center gap-2 py-2 xl:flex">
          <button
            onClick={() => setScratchpadOpen((o) => !o)}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
              scratchpadOpen
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
            title="กระดาษทดเร็ว"
          >
            <StickyNote className="h-4 w-4" />
          </button>
          <button
            onClick={() => setInstructionDrawerOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title="พจนานุกรมคำสั่งโจทย์ (?)"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            onClick={() => setAddVocabOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title="เพิ่มคำศัพท์ด่วน"
          >
            <Plus className="h-4 w-4" />
          </button>
        </aside>
      </div>

      {/* Overlays */}
      <InstructionDrawer
        open={instructionDrawerOpen}
        onClose={() => setInstructionDrawerOpen(false)}
      />
      <AddVocabModal
        open={addVocabOpen}
        defaultChapterId={activeChapter.id}
        onClose={() => setAddVocabOpen(false)}
        onAdd={addCustomVocab}
      />
    </div>
  );
}
