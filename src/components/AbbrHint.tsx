import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

export const ABBR_GLOSSARY: Record<
  string,
  { title: string; description: string }
> = {
  m: {
    title: 'M — Masculine noun',
    description:
      'Definite article: den / de (before vowels or d, h, n, t, z use den). Indefinite: een / e.',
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
      'International Phonetic Alphabet. Click the speaker icon next to any word to hear it aloud.',
  },
  k: {
    title: 'K1–K6 — Kapitel (Chapter)',
    description: 'Main units of Schwätzt Dir Lëtzebuergesch? Niveau A1.',
  },
  wk: {
    title: 'WK — Widderhuelungskapitel',
    description: 'Review chapter consolidating vocabulary and grammar from previous units.',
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

export const AbbrHint: React.FC<AbbrHintProps> = ({
  term,
  label,
  showIcon = true,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement | null>(null);
  const info = ABBR_GLOSSARY[term.toLowerCase()];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  if (!info) return <span className={className}>{label ?? term}</span>;

  return (
    <span
      ref={ref}
      className={`relative inline-flex items-center gap-0.5 ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
        aria-label={info.title}
      >
        <span>{label ?? term}</span>
        {showIcon && <HelpCircle className="h-2.5 w-2.5 opacity-70" />}
      </button>

      {open && (
        <span
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-full left-1/2 z-50 mb-1.5 w-56 -translate-x-1/2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-left normal-case tracking-normal shadow-lg"
        >
          <span className="block text-xs font-semibold text-[var(--accent)]">
            {info.title}
          </span>
          <span className="mt-0.5 block text-[11px] font-normal leading-snug text-[var(--ink-secondary)]">
            {info.description}
          </span>
        </span>
      )}
    </span>
  );
};
