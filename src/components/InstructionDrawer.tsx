import React, { useMemo, useState } from 'react';
import { X, Search, BookOpen } from 'lucide-react';
import { INSTRUCTIONS } from '../data/a1/instructions';
import { SpeakButton } from './SpeakButton';

interface InstructionDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const InstructionDrawer: React.FC<InstructionDrawerProps> = ({
  open,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INSTRUCTIONS;
    return INSTRUCTIONS.filter(
      (i) =>
        i.lu.toLowerCase().includes(q) ||
        i.en.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-[var(--border)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
              Instruction Decoder
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[var(--border)] p-3">
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search e.g. Lauschtert, match, tick..."
              className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {filtered.map((item) => (
            <div
              key={item.lu}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <span className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                    {item.lu}
                  </span>
                  <SpeakButton text={item.lu} />
                </div>
                {item.ipa && (
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {item.ipa}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium text-[var(--accent)]">
                {item.en}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {item.exampleLu} — {item.exampleEn}
              </p>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
};
