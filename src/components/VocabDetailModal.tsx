import React, { useEffect, useState } from 'react';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Pencil,
} from 'lucide-react';
import { CHAPTERS } from '../data/a1/chapters';
import type { FlashcardRating, VocabItem } from '../types';
import { getLodUrl } from '../utils/tts';
import { playRate, playSelect } from '../utils/sfx';
import { SpeakButton } from './SpeakButton';
import { AbbrHint } from './AbbrHint';

interface VocabDetailModalProps {
  item: VocabItem | null;
  rating?: FlashcardRating;
  onClose: () => void;
  onRate?: (vocabId: string, rating: FlashcardRating) => void;
  onEdit?: (item: VocabItem) => void;
  onPrev?: () => void;
  onNext?: () => void;
}

export const VocabDetailModal: React.FC<VocabDetailModalProps> = ({
  item,
  rating,
  onClose,
  onRate,
  onEdit,
  onPrev,
  onNext,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!item) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && onPrev) {
        playSelect();
        onPrev();
      } else if (e.key === 'ArrowRight' && onNext) {
        playSelect();
        onNext();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [item, onClose, onPrev, onNext]);

  if (!item) return null;

  const chapter = CHAPTERS.find((c) => c.id === item.chapterId);
  const fullWord = item.article ? `${item.article} ${item.lu}` : item.lu;

  const handleCopy = () => {
    navigator.clipboard?.writeText(fullWord).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/25 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
          <div className="flex items-center gap-2">
            {chapter ? (
              <AbbrHint
                term={chapter.isReview ? 'wk' : 'k'}
                label={chapter.code}
                className="rounded bg-[var(--accent-soft)] text-[var(--accent)]"
              />
            ) : item.chapterId === 'commands' ? (
              <AbbrHint
                term="cmd"
                label="CMD"
                className="rounded bg-[var(--warning-soft)] text-[var(--warning)]"
              />
            ) : null}
            <AbbrHint term={item.pos} label={item.pos} />
            {item.gender && (
              <AbbrHint
                term={item.gender}
                className="rounded bg-[var(--bg-subtle)]"
              />
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
            title="Close (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main word card body */}
        <div className="px-6 py-7 text-center">
          {item.article && (
            <p className="text-sm font-medium text-[var(--accent)]">
              {item.article}
            </p>
          )}
          <h2 className="font-display mt-1 text-4xl font-semibold tracking-tight text-[var(--ink-primary)]">
            {item.lu}
          </h2>

          {/* IPA + Native LOD audio */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <SpeakButton text={fullWord} label="Listen" size="md" />
            {item.ipa && (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                {item.ipa}
                <AbbrHint term="ipa" label="?" showIcon={false} />
              </span>
            )}
          </div>

          <div className="my-5 border-t border-[var(--border)]" />

          <p className="text-xl font-semibold text-[var(--accent)]">
            {item.en}
          </p>

          {item.exampleLu && (
            <div className="mt-5 rounded-xl bg-[var(--bg-canvas)] px-4 py-3 text-left">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs leading-relaxed">
                  <p className="font-medium text-[var(--ink-primary)]">
                    {item.exampleLu}
                  </p>
                  {item.exampleEn && (
                    <p className="mt-0.5 text-[var(--ink-secondary)]">
                      {item.exampleEn}
                    </p>
                  )}
                </div>
                <SpeakButton text={item.exampleLu} />
              </div>
            </div>
          )}

          {/* Quick mastery rating */}
          {onRate && (
            <div className="mt-6 flex items-center justify-center gap-2">
              {(['again', 'good', 'easy'] as const).map((r) => {
                const active = rating === r;
                const styles =
                  r === 'again'
                    ? active
                      ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                      : 'border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]'
                    : r === 'good'
                      ? active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
                      : active
                        ? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
                        : 'border-[var(--border)] text-[var(--ink-secondary)] hover:bg-[var(--success-soft)] hover:text-[var(--success)]';
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      playRate(r);
                      onRate(item.id, r);
                    }}
                    className={`rounded-full border px-3.5 py-1 text-xs font-medium capitalize transition ${styles}`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-canvas)] px-4 py-2.5">
          <div className="flex items-center gap-1">
            {onPrev && (
              <button
                onClick={() => {
                  playSelect();
                  onPrev();
                }}
                className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]"
                title="Previous word (←)"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            {onNext && (
              <button
                onClick={() => {
                  playSelect();
                  onNext();
                }}
                className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]"
                title="Next word (→)"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {item.isCustom && onEdit && (
              <button
                type="button"
                onClick={() => {
                  playSelect();
                  onClose();
                  onEdit(item);
                }}
                className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[var(--success)]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
            <a
              href={getLodUrl(item.lu)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              LOD.lu
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
