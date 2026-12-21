import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle } from 'lucide-react';

export const ABBR_GLOSSARY: Record<
  string,
  { title: string; description: string }
> = {
  m: {
    title: 'M — Masculine noun',
    description:
      'Definite article: den / de (use den before vowels or d, h, n, t, z). Indefinite: een / e.',
  },
  f: {
    title: 'F — Feminine noun',
    description: 'Definite article: d’. Indefinite article: eng.',
  },
  n: {
    title: 'N — Neuter noun',
    description: 'Definite article: d’. Indefinite article: een / e.',
  },
  pl: {
    title: 'PL — Plural noun',
    description: 'Definite article in plural is always d’.',
  },
  noun: {
    title: 'Noun',
    description: 'Always capitalized in Luxembourgish (just like German).',
  },
  verb: {
    title: 'Verb',
    description: 'Base/infinitive form usually ends in -en (e.g. schwätzen, kommen).',
  },
  phrase: {
    title: 'Phrase',
    description: 'Common everyday expression — learn it as one chunk.',
  },
  adj: {
    title: 'Adjective',
    description: 'Describing word (e.g. gutt, grouss, séier).',
  },
  ipa: {
    title: 'IPA — Pronunciation',
    description:
      'International Phonetic Alphabet. Tap the speaker icon for an approximate German (de) reading, or LOD for native Luxembourgish audio.',
  },
  k: {
    title: 'K1–K6 — Kapitel (Chapter)',
    description: 'Main units of Schwätzt Dir Lëtzebuergesch? Niveau A1.',
  },
  wk: {
    title: 'WK — Widderhuelungskapitel',
    description: 'Review chapter consolidating vocabulary and grammar from previous units.',
  },
  cmd: {
    title: 'CMD — Textbook Command',
    description: 'Common instruction verb or phrase found in Schwätzt Dir Lëtzebuergesch? A1 exercises.',
  },
  v2: {
    title: 'V2 Rule — Verb Second',
    description:
      'In normal statements, the conjugated verb always sits in the 2nd position of the sentence.',
  },
  ab: {
    title: 'A-B Loop',
    description:
      'Press [ to mark start point A and ] to mark end point B to repeat a tricky sentence.',
  },
};

interface AbbrHintProps {
  term: keyof typeof ABBR_GLOSSARY | string;
  label?: string;
  showIcon?: boolean;
  className?: string;
}

const TOOLTIP_WIDTH = 240;
const VIEWPORT_PAD = 12;

export const AbbrHint: React.FC<AbbrHintProps> = ({
  term,
  label,
  showIcon = true,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; place: 'top' | 'bottom' }>({
    top: 0,
    left: 0,
    place: 'top',
  });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const info = ABBR_GLOSSARY[term.toLowerCase()];

  const updatePosition = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const clampedLeft = Math.min(
      Math.max(VIEWPORT_PAD, centerX - TOOLTIP_WIDTH / 2),
      window.innerWidth - TOOLTIP_WIDTH - VIEWPORT_PAD
    );

    const spaceAbove = rect.top;
    const place: 'top' | 'bottom' = spaceAbove > 110 ? 'top' : 'bottom';
    const top = place === 'top' ? rect.top - 8 : rect.bottom + 8;

    setPos({ top, left: clampedLeft, place });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    const onDocClick = (e: MouseEvent) => {
      if (btnRef.current && !btnRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    document.addEventListener('mousedown', onDocClick);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('mousedown', onDocClick);
    };
  }, [open, updatePosition]);

  if (!info) return <span className={className}>{label ?? term}</span>;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onMouseEnter={() => {
          updatePosition();
          setOpen(true);
        }}
        onMouseLeave={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          updatePosition();
          setOpen((o) => !o);
        }}
        className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] ${className}`}
        aria-label={info.title}
      >
        <span>{label ?? term}</span>
        {showIcon && <HelpCircle className="h-2.5 w-2.5 opacity-70" />}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: TOOLTIP_WIDTH,
              transform: pos.place === 'top' ? 'translateY(-100%)' : 'none',
            }}
            className="pointer-events-none z-[100] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-left shadow-xl"
          >
            <p className="text-xs font-semibold text-[var(--accent)]">
              {info.title}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              {info.description}
            </p>
          </div>,
          document.body
        )}
    </>
  );
};
