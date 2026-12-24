import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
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
  GraduationCap,
  Link2,
  Languages,
  Cloud,
  LogIn,
  LogOut,
  Loader2,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './firebase';
import {
  clearAllCloudHistory,
  deleteCloudHistory,
  deleteCloudVocab,
  mergeLocalStateIntoCloud,
  pushUserStudyState,
  signInWithGoogle,
  signOutAccount,
  subscribeToCloudSync,
  upsertCloudHistory,
  upsertCloudVocab,
} from './utils/cloudSync';
import { CHAPTERS, SDL_LINKS } from './data/a1/chapters';
import { BUILTIN_VOCAB, COMMAND_VOCAB } from './data/a1/vocab';
import { INSTRUCTIONS } from './data/a1/instructions';
import type {
  FlashcardRating,
  NavSection,
  StudyState,
  ThemeMode,
  TranslationHistoryItem,
  VocabItem,
} from './types';
import {
  exportStudyBackup,
  getChapterProgress,
  importStudyBackup,
  loadStudyState,
  saveStudyState,
} from './utils/storage';
import { playSelect, playToggle } from './utils/sfx';
import { HomeOverview } from './components/HomeOverview';
import { VocabView } from './components/VocabView';
import { TranslatorView } from './components/TranslatorView';
import { InstructionsView, OrthografieView } from './components/ReferenceViews';
import { LinksView } from './components/LinksView';
import { InstructionDrawer } from './components/InstructionDrawer';
import { AddVocabModal } from './components/AddVocabModal';
import { TutorialModal } from './components/TutorialModal';

// Lazy-load ChapterWorkspace so pdfjs-dist is code-split out of initial bundle
const ChapterWorkspace = lazy(() =>
  import('./components/ChapterWorkspace').then((m) => ({
    default: m.ChapterWorkspace,
  }))
);

export default function App() {
  const [state, setState] = useState<StudyState>(() => loadStudyState());
  const [section, setSection] = useState<NavSection>('overview');
  const [activeChapterId, setActiveChapterId] = useState<string>(
    () => loadStudyState().lastChapterId || 'kapitel-1'
  );
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [instructionDrawerOpen, setInstructionDrawerOpen] = useState(false);
  const [addVocabOpen, setAddVocabOpen] = useState(false);
  const [editingVocab, setEditingVocab] = useState<VocabItem | null>(null);
  const [prefillVocab, setPrefillVocab] = useState<Partial<VocabItem> | null>(null);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(() => {
    try {
      return !localStorage.getItem('luxem_tutorial_seen_v1');
    } catch {
      return false;
    }
  });

  // Cloud sync (Firebase Auth + Firestore)
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [authError, setAuthError] = useState<string | null>(null);
  const remoteUpdateRef = useRef(false);
  const cloudReadyRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Ephemeral local media files (never uploaded, never stored in localStorage)
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [audioPlaylists, setAudioPlaylists] = useState<Record<string, File[]>>({});

  const backupInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveStudyState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  // Listen to Firebase Auth state & attach scoped Firestore listeners
  useEffect(() => {
    let unsubCloud: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      unsubCloud?.();
      unsubCloud = null;
      cloudReadyRef.current = false;
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setSyncStatus('idle');
        return;
      }

      setSyncStatus('syncing');
      try {
        await mergeLocalStateIntoCloud(nextUser.uid, stateRef.current);
        cloudReadyRef.current = true;
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
        return;
      }

      unsubCloud = subscribeToCloudSync(nextUser.uid, {
        onUserState: (cloud) => {
          remoteUpdateRef.current = true;
          setState((prev) => ({
            ...prev,
            theme: cloud.theme ?? prev.theme,
            lastChapterId: cloud.lastChapterId ?? prev.lastChapterId,
            quickScratchpad: cloud.quickScratchpad ?? prev.quickScratchpad,
            progress: cloud.progress ?? prev.progress,
            flashcardRatings: cloud.flashcardRatings ?? prev.flashcardRatings,
          }));
          setSyncStatus('synced');
        },
        onCustomVocab: (items) => {
          setState((prev) => ({ ...prev, customVocab: items }));
        },
        onHistory: (items) => {
          setState((prev) => ({ ...prev, translateHistory: items }));
        },
        onError: () => {
          setSyncStatus('error');
        },
      });
    });

    return () => {
      unsubCloud?.();
      unsubAuth();
    };
  }, []);

  // Push preferences/progress/ratings/scratchpad changes to Firestore (debounced)
  useEffect(() => {
    if (!user || !cloudReadyRef.current) return;
    if (remoteUpdateRef.current) {
      remoteUpdateRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      pushUserStudyState(user.uid, state).catch(() => setSyncStatus('error'));
    }, 600);
    return () => clearTimeout(timer);
  }, [
    user,
    state.theme,
    state.lastChapterId,
    state.progress,
    state.flashcardRatings,
    state.quickScratchpad,
  ]);

  // Global '?' shortcut to toggle Instruction Decoder
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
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
    () => [...state.customVocab, ...BUILTIN_VOCAB, ...COMMAND_VOCAB],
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
        c.titleEn.toLowerCase().includes(q) ||
        c.summaryEn.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    ).slice(0, 4);
    const vocab = allVocab
      .filter(
        (v) =>
          v.lu.toLowerCase().includes(q) ||
          v.en.toLowerCase().includes(q)
      )
      .slice(0, 5);
    const instructions = INSTRUCTIONS.filter(
      (i) => i.lu.toLowerCase().includes(q) || i.en.toLowerCase().includes(q)
    ).slice(0, 3);
    return { chapters, vocab, instructions };
  }, [searchQuery, allVocab]);

  const closeDrawerOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const navigateSection = (next: NavSection) => {
    playSelect();
    setSection(next);
    closeDrawerOnMobile();
  };

  const openChapter = (chapterId: string) => {
    playSelect();
    setActiveChapterId(chapterId);
    setSection('chapter');
    setState((prev) => ({ ...prev, lastChapterId: chapterId }));
    closeDrawerOnMobile();
  };

  const toggleChapterComplete = (chapterId: string) => {
    playToggle();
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
    if (user && cloudReadyRef.current) {
      upsertCloudVocab(user.uid, item).catch(() => setSyncStatus('error'));
    }
  };

  const updateCustomVocab = (updated: VocabItem) => {
    setState((prev) => ({
      ...prev,
      customVocab: prev.customVocab.map((v) => (v.id === updated.id ? updated : v)),
    }));
    if (user && cloudReadyRef.current) {
      upsertCloudVocab(user.uid, updated).catch(() => setSyncStatus('error'));
    }
  };

  const deleteCustomVocab = (id: string) => {
    setState((prev) => ({
      ...prev,
      customVocab: prev.customVocab.filter((v) => v.id !== id),
    }));
    if (user && cloudReadyRef.current) {
      deleteCloudVocab(user.uid, id).catch(() => setSyncStatus('error'));
    }
  };

  const saveTranslationHistory = (
    entry: Omit<TranslationHistoryItem, 'id' | 'createdAt'>
  ) => {
    const qNorm = entry.query.trim().toLowerCase();
    const newItem: TranslationHistoryItem = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      direction: entry.direction,
      query: entry.query.trim(),
      result: entry.result.trim(),
      createdAt: Date.now(),
    };
    setState((prev) => {
      const existing = prev.translateHistory ?? [];
      // Remove duplicate query in same direction so newest rises to top
      const deduped = existing.filter(
        (h) =>
          !(
            h.direction === entry.direction &&
            h.query.trim().toLowerCase() === qNorm
          )
      );
      return {
        ...prev,
        translateHistory: [newItem, ...deduped].slice(0, 100),
      };
    });
    if (user && cloudReadyRef.current) {
      upsertCloudHistory(user.uid, newItem).catch(() => setSyncStatus('error'));
    }
  };

  const deleteTranslationHistory = (id: string) => {
    setState((prev) => ({
      ...prev,
      translateHistory: (prev.translateHistory ?? []).filter((h) => h.id !== id),
    }));
    if (user && cloudReadyRef.current) {
      deleteCloudHistory(user.uid, id).catch(() => setSyncStatus('error'));
    }
  };

  const clearTranslationHistory = () => {
    setState((prev) => ({ ...prev, translateHistory: [] }));
    if (user && cloudReadyRef.current) {
      clearAllCloudHistory(user.uid).catch(() => setSyncStatus('error'));
    }
  };

  const handleSignIn = async () => {
    playSelect();
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${window.location.hostname}" is not authorized in Firebase Auth yet.`
        );
      } else if (
        code === 'auth/popup-blocked' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setAuthError('popup-fallback');
      } else if (code !== 'auth/popup-closed-by-user') {
        setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
      }
    }
  };

  const handleSignOut = async () => {
    playSelect();
    await signOutAccount();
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
    playToggle();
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
      alert('Could not import backup file. Please choose a valid JSON export.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--bg-chrome)] text-[var(--ink-primary)]">
      <input
        ref={backupInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportBackup}
      />

      {/* Top App Bar (Google Workspace / Gmail style) */}
      <header className="flex min-h-14 shrink-0 items-center justify-between gap-2 px-3 pt-[env(safe-area-inset-top)] md:gap-3">
        {/* Left: Menu + Brand */}
        <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title="Toggle navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            onClick={() => navigateSection('overview')}
            className="flex items-center gap-2 rounded-lg px-1 py-1 text-left md:px-1.5"
          >
            <span className="font-display text-2xl font-bold tracking-tight text-[var(--accent)]">
              Luxem
            </span>
            <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[var(--accent)]">
              A1
            </span>
            <span className="hidden text-[10px] font-medium text-[var(--ink-muted)] sm:inline">
              v1.7.81
            </span>
          </button>
        </div>

        {/* Center: Gmail-style Global Search (tablet & desktop) */}
        <div className="relative hidden max-w-xl flex-1 sm:block">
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
              placeholder="Search chapters, vocabulary, or commands..."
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
            <div className="absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl">
              {searchResults.chapters.length === 0 &&
              searchResults.vocab.length === 0 &&
              searchResults.instructions.length === 0 ? (
                <p className="px-4 py-4 text-center text-xs text-[var(--ink-muted)]">
                  No results for “{searchQuery}”
                </p>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto p-2">
                  {searchResults.chapters.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        Chapters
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
                          <span className="truncate text-xs text-[var(--ink-muted)]">
                            {c.titleEn}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.vocab.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        Vocabulary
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
                          <span className="truncate text-xs text-[var(--ink-secondary)]">
                            {v.en}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.instructions.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        Commands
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
                          <span className="text-xs text-[var(--ink-secondary)]">
                            {i.en}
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
          {user ? (
            <button
              onClick={handleSignOut}
              className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)]/80 px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--danger)]"
              title={`Signed in as ${user.email || user.displayName || 'User'} — click to sign out`}
            >
              {syncStatus === 'syncing' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              ) : (
                <Cloud
                  className={`h-3.5 w-3.5 ${
                    syncStatus === 'error'
                      ? 'text-[var(--danger)]'
                      : 'text-[var(--success)]'
                  }`}
                />
              )}
              <span className="hidden max-w-[90px] truncate lg:inline">
                {syncStatus === 'error' ? 'Sync error' : 'Synced'}
              </span>
              <LogOut className="h-3 w-3 opacity-60" />
            </button>
          ) : (
            <button
              onClick={handleSignIn}
              className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
              title="Sign in with Google to sync words & history across computer and iPhone"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign in</span>
            </button>
          )}

          <button
            onClick={cycleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title={`Theme: ${state.theme} (click to switch)`}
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
            title="Export backup (JSON)"
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            onClick={() => backupInputRef.current?.click()}
            className="hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] sm:flex"
            title="Import backup (JSON)"
          >
            <Upload className="h-4 w-4" />
          </button>

          <button
            onClick={() => setTutorialOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)]/80 px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
            title="Open how-to tutorial"
          >
            <GraduationCap className="h-4 w-4" />
            <span className="hidden md:inline">Guide</span>
          </button>

          <button
            onClick={() => setInstructionDrawerOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title="Instruction Decoder (?)"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </header>

      {authError && (
        <div
          role="alert"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--warning)]/30 bg-[var(--warning-soft)] px-4 py-2 text-xs text-[var(--warning)]"
        >
          {authError === 'popup-fallback' ? (
            <span>
              Popup sign-in was blocked or domain is not authorized yet.{' '}
              <a
                href={typeof window !== 'undefined' ? window.location.href : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline"
              >
                Open in Browser to Sign In
              </a>
            </span>
          ) : (
            <span>{authError}</span>
          )}
          <button
            type="button"
            onClick={() => setAuthError(null)}
            className="rounded p-0.5 hover:opacity-70"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace Frame */}
      <div className="relative flex min-h-0 flex-1 gap-0 overflow-hidden md:gap-2 md:px-2 md:pb-2">
        {/* Mobile drawer backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] md:hidden"
          />
        )}

        {/* Left Navigation Sidebar (Slide-over drawer on mobile, inline on desktop) */}
        {sidebarOpen && (
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col overflow-y-auto border-r border-[var(--border)] bg-[var(--bg-chrome)] px-3 py-3 shadow-2xl md:static md:z-auto md:w-60 md:border-r-0 md:bg-transparent md:px-1 md:py-1 md:shadow-none">
            {/* Mobile drawer header */}
            <div className="mb-2 flex items-center justify-between px-1 md:hidden">
              <span className="font-display text-xl font-bold text-[var(--accent)]">
                Luxem <span className="text-xs font-semibold">A1</span>
              </span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Primary Compose-style button */}
            <button
              onClick={() => {
                setEditingVocab(null);
                setPrefillVocab(null);
                setAddVocabOpen(true);
                closeDrawerOnMobile();
              }}
              className="mb-3 flex items-center gap-2.5 self-start rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)] shadow-xs transition hover:shadow-md"
            >
              <Plus className="h-4 w-4 text-[var(--accent)]" />
              Add word
            </button>

            {/* Primary Nav */}
            <nav className="space-y-0.5">
              <button
                onClick={() => navigateSection('overview')}
                className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'overview'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Inbox className="h-4 w-4 shrink-0" />
                Overview
              </button>

              <button
                onClick={() => navigateSection('vocab')}
                className={`flex w-full items-center justify-between gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'vocab'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Layers className="h-4 w-4 shrink-0" />
                  Vocab & Cards
                </span>
                <span className="text-xs tabular-nums opacity-70">{allVocab.length}</span>
              </button>

              <button
                onClick={() => navigateSection('translator')}
                className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'translator'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Languages className="h-4 w-4 shrink-0" />
                Translator
              </button>

              <button
                onClick={() => navigateSection('instructions')}
                className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'instructions'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                Commands
              </button>

              <button
                onClick={() => navigateSection('orthografie')}
                className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'orthografie'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <FileType2 className="h-4 w-4 shrink-0" />
                Orthografie 2020
              </button>

              <button
                onClick={() => navigateSection('links')}
                className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm transition ${
                  section === 'links'
                    ? 'bg-[var(--bg-active)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Link2 className="h-4 w-4 shrink-0" />
                Links & Downloads
              </button>
            </nav>

            {/* Chapters label */}
            <div className="mb-1.5 mt-5 flex items-center justify-between px-3.5">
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

            <div className="flex-1 space-y-0.5">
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
                    <span className="truncate">{ch.titleEn}</span>
                  </button>
                );
              })}
            </div>

            {/* Mobile backup actions */}
            <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3 sm:hidden">
              <button
                onClick={() => {
                  exportStudyBackup(state);
                  setSidebarOpen(false);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
              >
                <Download className="h-3.5 w-3.5" />
                Backup
              </button>
              <button
                onClick={() => {
                  backupInputRef.current?.click();
                  setSidebarOpen(false);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
              >
                <Upload className="h-3.5 w-3.5" />
                Restore
              </button>
            </div>

            {/* Footer reference link */}
            <a
              href={SDL_LINKS.home}
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]/70 px-3 py-2 text-[11px] text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">INLL · sdl.inll.lu</span>
            </a>
          </aside>
        )}

        {/* Main Rounded Content Sheet (full-bleed on mobile) */}
        <main className="min-w-0 flex-1 overflow-hidden border-t border-[var(--border)] bg-[var(--bg-surface)] md:rounded-2xl md:border md:shadow-xs">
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
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-sm text-[var(--ink-muted)]">
                  Loading study workspace...
                </div>
              }
            >
              <ChapterWorkspace
                chapter={activeChapter}
                progress={getChapterProgress(state, activeChapter.id)}
                chapterVocab={chapterVocab}
                pdfFile={pdfFile}
                audioPlaylist={audioPlaylists[activeChapter.id] ?? []}
                onSelectPdf={setPdfFile}
                onSelectAudioPlaylist={(files) =>
                  setAudioPlaylists((prev) => ({
                    ...prev,
                    [activeChapter.id]: files,
                  }))
                }
                onPageChange={(page) => updatePage(activeChapter.id, page)}
                onNoteChange={(note) => updateNote(activeChapter.id, note)}
                onToggleComplete={() => toggleChapterComplete(activeChapter.id)}
                onOpenAddVocab={() => setAddVocabOpen(true)}
                onOpenInstructions={() => setInstructionDrawerOpen(true)}
              />
            </Suspense>
          )}

          {section === 'vocab' && (
            <VocabView
              allVocab={allVocab}
              ratings={state.flashcardRatings}
              onRate={rateFlashcard}
              onEditCustom={(item) => {
                setPrefillVocab(null);
                setEditingVocab(item);
                setAddVocabOpen(true);
              }}
              onDeleteCustom={deleteCustomVocab}
              onOpenAddVocab={() => {
                setEditingVocab(null);
                setPrefillVocab(null);
                setAddVocabOpen(true);
              }}
            />
          )}

          {section === 'translator' && (
            <TranslatorView
              allVocab={allVocab}
              history={state.translateHistory ?? []}
              onSaveHistory={saveTranslationHistory}
              onDeleteHistory={deleteTranslationHistory}
              onClearHistory={clearTranslationHistory}
              onAddToVocab={(prefill) => {
                playSelect();
                setEditingVocab(null);
                setPrefillVocab(prefill);
                setAddVocabOpen(true);
              }}
            />
          )}
          {section === 'instructions' && <InstructionsView />}
          {section === 'orthografie' && <OrthografieView />}
          {section === 'links' && <LinksView />}
        </main>

        {/* Quick Scratchpad panel (when toggled from right rail) */}
        {scratchpadOpen && (
          <aside className="hidden w-72 shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-xs xl:flex">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
              <span className="text-xs font-semibold text-[var(--ink-primary)]">
                Quick Scratchpad
              </span>
              <button
                onClick={() => setScratchpadOpen(false)}
                className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1 border-b border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5">
              {['ë', 'é', 'ä', '’'].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      quickScratchpad: prev.quickScratchpad + ch,
                    }))
                  }
                  className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-medium hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  title={`Insert ${ch}`}
                >
                  {ch}
                </button>
              ))}
            </div>
            <textarea
              value={state.quickScratchpad}
              onChange={(e) =>
                setState((prev) => ({ ...prev, quickScratchpad: e.target.value }))
              }
              placeholder="Jot down words or sentences while reading..."
              className="flex-1 resize-none bg-transparent p-3.5 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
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
            title="Quick Scratchpad"
          >
            <StickyNote className="h-4 w-4" />
          </button>
          <button
            onClick={() => setInstructionDrawerOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title="Instruction Decoder (?)"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            onClick={() => setAddVocabOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            title="Quick add word"
          >
            <Plus className="h-4 w-4" />
          </button>
        </aside>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="mobile-bottom-nav flex shrink-0 items-stretch justify-around border-t border-[var(--border)] bg-[var(--bg-surface)] pt-1.5 md:hidden"
      >
        {(
          [
            { id: 'overview', label: 'Home', icon: Inbox },
            { id: 'vocab', label: 'Vocab', icon: Layers },
            { id: 'translator', label: 'Translate', icon: Languages },
            { id: 'orthografie', label: 'Ref', icon: FileType2 },
          ] as Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigateSection(item.id)}
              className={`flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition ${
                active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.25]' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => {
            playSelect();
            setSidebarOpen(true);
          }}
          className={`flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition ${
            section === 'chapter' || section === 'instructions' || section === 'links'
              ? 'text-[var(--accent)]'
              : 'text-[var(--ink-muted)]'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Overlays */}
      <InstructionDrawer
        open={instructionDrawerOpen}
        onClose={() => setInstructionDrawerOpen(false)}
      />
      <AddVocabModal
        open={addVocabOpen}
        defaultChapterId={activeChapter.id}
        existingVocab={allVocab}
        editingItem={editingVocab}
        prefillItem={prefillVocab}
        onClose={() => {
          setAddVocabOpen(false);
          setEditingVocab(null);
          setPrefillVocab(null);
        }}
        onAdd={addCustomVocab}
        onUpdate={updateCustomVocab}
      />
      <TutorialModal
        open={tutorialOpen}
        onClose={(markSeen) => {
          setTutorialOpen(false);
          if (markSeen) {
            try {
              localStorage.setItem('luxem_tutorial_seen_v1', '1');
            } catch {
              // ignore storage errors
            }
          }
        }}
      />
    </div>
  );
}
