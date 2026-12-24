import React, { useMemo, useState } from 'react';
import { X, History, Trash2, Search, ArrowRight, RotateCcw } from 'lucide-react';
import type { TranslationHistoryItem } from '../types';
import { playSelect } from '../utils/sfx';

interface TranslationHistoryDrawerProps {
  open: boolean;
  history: TranslationHistoryItem[];
  onClose: () => void;
  onSelect: (item: TranslationHistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString();
}

export const TranslationHistoryDrawer: React.FC<TranslationHistoryDrawerProps> = ({
  open,
  history,
  onClose,
  onSelect,
  onDelete,
  onClearAll,
}) => {
  const [filter, setFilter] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const sorted = [...history].sort((a, b) => b.createdAt - a.createdAt);
    if (!q) return sorted;
    return sorted.filter(
      (item) =>
        item.query.toLowerCase().includes(q) ||
        item.result.toLowerCase().includes(q)
    );
  }, [history, filter]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/25 backdrop-blur-[1px]"
        onClick={() => {
          setConfirmClear(false);
          onClose();
        }}
      />
      <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        {/* Header (Google Translate style) */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
              History
            </h2>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] tabular-nums text-[var(--ink-muted)]">
              {history.length}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {history.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => {
                  playSelect();
                  setConfirmClear(true);
                }}
                className="rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                onClose();
              }}
              className="rounded-full p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              aria-label="Close history"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Confirm Clear All Banner */}
        {confirmClear && (
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--danger-soft)] px-4 py-2.5 text-xs text-[var(--danger)]">
            <span className="font-medium">Clear all history?</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-full bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--ink-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="rounded-full bg-[var(--danger)] px-2.5 py-1 font-medium text-white"
              >
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Search filter */}
        <div className="border-b border-[var(--border)] px-4 py-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search translation history..."
              className="w-full bg-transparent text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            {filter && (
              <button
                type="button"
                onClick={() => setFilter('')}
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* List */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center text-xs text-[var(--ink-muted)]">
              <RotateCcw className="mb-2 h-6 w-6 opacity-40" />
              <p>
                {history.length === 0
                  ? 'No translations saved yet. Translate a word or sentence to build your history.'
                  : 'No matching entries found.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-start justify-between gap-2 px-4 py-3 transition hover:bg-[var(--bg-subtle)]/70"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playSelect();
                      onSelect(item);
                      onClose();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                      <span>{item.direction === 'lb-en' ? 'LB' : 'EN'}</span>
                      <ArrowRight className="h-2.5 w-2.5" />
                      <span>{item.direction === 'lb-en' ? 'EN' : 'LB'}</span>
                      <span className="ml-auto normal-case tracking-normal opacity-75">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="truncate font-display text-sm font-semibold text-[var(--ink-primary)]">
                      {item.query}
                    </p>
                    {item.result && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-[var(--accent)]">
                        {item.result}
                      </p>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSelect();
                      onDelete(item.id);
                    }}
                    className="shrink-0 rounded-full p-1.5 text-[var(--ink-muted)] opacity-70 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] hover:opacity-100"
                    title="Delete entry"
                    aria-label="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
