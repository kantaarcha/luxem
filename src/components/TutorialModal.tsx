import React, { useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Volume2,
  BookOpen,
  Layers,
  Keyboard,
} from 'lucide-react';

interface TutorialModalProps {
  open: boolean;
  onClose: (markSeen: boolean) => void;
}

const STEPS = [
  {
    icon: BookOpen,
    eyebrow: 'Step 1 of 5 · Welcome',
    title: 'How Luxem A1 helps you self-study',
    body: 'The official textbook “Schwätzt Dir Lëtzebuergesch? A1” is written entirely in Luxembourgish. Luxem A1 is your English companion desk: read your book on the left while checking vocabulary, exercise commands, grammar, and pronunciation on the right.',
    tips: [
      'Everything saves automatically in your browser (localStorage).',
      'No account or backend required — use Export/Import JSON anytime to back up.',
      'Tip: hover or click any small “?” badge (like M, F, N, IPA) to see what it means.',
    ],
  },
  {
    icon: FileUp,
    eyebrow: 'Step 2 of 5 · Local PDF & Audio',
    title: 'Load your own PDF & audio playlist',
    body: 'Because the textbook is copyrighted by INLL, this app does not download or host the book automatically. Instead, drag and drop your own PDF file into any chapter workspace — it stays strictly inside your browser and is never uploaded.',
    tips: [
      'Your last PDF page number is remembered separately for each chapter.',
      'In the bottom Audio Bar, you can pick multiple MP3/WAV tracks at once (e.g. Audio 01–32).',
      'No local audio yet? Click the “sdl.inll.lu” button to open the official chapter audio.',
    ],
  },
  {
    icon: Volume2,
    eyebrow: 'Step 3 of 5 · Native & AI Speaker',
    title: 'Authentic Luxembourgish pronunciation',
    body: 'The speaker button first plays authentic human Luxembourgish audio from LOD.lu (the official national dictionary). For full sentences, it falls back strictly to German (de) — never English.',
    tips: [
      'A tiny label appears after playback showing whether you heard “Native LOD.lu” or “DE approx”.',
      'If your browser blocks inline audio, click “LOD” or “AI (LB)” (ZLS Sproochmaschinn.lu — official Luxembourgish AI voice).',
      'Hover or click any “?” badge (M, F, N, IPA, V2) — tooltips float cleanly above every frame.',
    ],
  },
  {
    icon: Layers,
    eyebrow: 'Step 4 of 5 · Vocabulary & Flashcards',
    title: 'Save unfamiliar words & drill with cards',
    body: 'Spot a word you don’t recognize in your PDF? Click “+ Add word” in the sidebar or right rail. It includes one-click buttons for Luxembourgish accents (ë, é, ä, ’) so you never have to switch keyboards.',
    tips: [
      'Switch to Flashcards mode in “Vocab & Cards” to review words.',
      'Use “Shuffle” or “Again only” to focus strictly on tricky words.',
      'Rate cards Again / Good / Easy to track what sticks.',
    ],
  },
  {
    icon: Keyboard,
    eyebrow: 'Step 5 of 5 · Shortcuts & Quick Tools',
    title: 'Study faster with keyboard shortcuts',
    body: 'Here are the shortcuts built into the workspace so your hands can stay on the keyboard while reading and listening:',
    tips: [
      '?  — Open or close the Instruction Decoder drawer from anywhere.',
      'Space  — Play/pause audio (or flip a Flashcard when practicing).',
      '← / →  — Seek audio ±5 seconds (or move between Flashcards).',
      '[  /  ]  — Set start point A and end point B for audio looping.',
    ],
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ open, onClose }) => {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  const finish = () => {
    setStep(0);
    onClose(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
        onClick={() => onClose(true)}
      />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              {current.eyebrow}
            </span>
          </div>
          <button
            onClick={() => onClose(true)}
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
            title="Close tutorial"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          <h2 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
            {current.title}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {current.body}
          </p>

          <ul className="mt-4 space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-4 text-xs leading-relaxed text-[var(--ink-primary)]">
            {current.tips.map((tip) => (
              <li key={tip} className="flex gap-2">
                <span className="mt-0.5 text-[var(--accent)]">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-canvas)] px-5 py-3">
          {/* Progress dots */}
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setStep(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step
                    ? 'w-5 bg-[var(--accent)]'
                    : 'w-1.5 bg-[var(--border-strong)] hover:bg-[var(--ink-muted)]'
                }`}
                aria-label={`Go to step ${idx + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 ? (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
            ) : (
              <button
                onClick={finish}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                Skip
              </button>
            )}

            {isLast ? (
              <button
                onClick={finish}
                className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                Start studying
              </button>
            ) : (
              <button
                onClick={() => setStep((s) => s + 1)}
                className="flex items-center gap-1 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
