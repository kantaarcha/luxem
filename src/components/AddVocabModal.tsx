import React, { useState } from 'react';
import { X, Plus, Sparkles, Loader2, ExternalLink } from 'lucide-react';
import { CHAPTERS } from '../data/a1/chapters';
import type { VocabItem } from '../types';
import { getLodUrl } from '../utils/tts';
import { suggestVocabDetails } from '../utils/vocabAssist';
import { playSelect } from '../utils/sfx';
import { AbbrHint } from './AbbrHint';

interface AddVocabModalProps {
  open: boolean;
  defaultChapterId: string;
  onClose: () => void;
  onAdd: (item: VocabItem) => void;
}

const ACCENTS = ['ë', 'é', 'ä', '’', 'Ë', 'É', 'Ä'];

export const AddVocabModal: React.FC<AddVocabModalProps> = ({
  open,
  defaultChapterId,
  onClose,
  onAdd,
}) => {
  const [lu, setLu] = useState('');
  const [article, setArticle] = useState('');
  const [gender, setGender] = useState<VocabItem['gender'] | ''>('');
  const [ipa, setIpa] = useState('');
  const [en, setEn] = useState('');
  const [chapterId, setChapterId] = useState(defaultChapterId);
  const [pos, setPos] = useState<VocabItem['pos']>('noun');
  const [exampleLu, setExampleLu] = useState('');
  const [exampleEn, setExampleEn] = useState('');
  const [assisting, setAssisting] = useState(false);
  const [assistNote, setAssistNote] = useState<{
    text: string;
    source: 'lod-api' | 'smart-estimate';
  } | null>(null);

  if (!open) return null;

  const handleAutoFill = async () => {
    const input = lu.trim();
    if (!input) return;
    playSelect();
    setAssisting(true);
    setAssistNote(null);

    try {
      const suggestion = await suggestVocabDetails(input);
      if (suggestion.article && !article.trim()) setArticle(suggestion.article);
      if (suggestion.lu && suggestion.article && suggestion.lu !== input) {
        setLu(suggestion.lu);
      }
      if (suggestion.pos) setPos(suggestion.pos);
      if (suggestion.gender) setGender(suggestion.gender);
      if (suggestion.ipa) setIpa(suggestion.ipa);
      if (suggestion.en && !en.trim()) setEn(suggestion.en);
      setAssistNote({ text: suggestion.note, source: suggestion.source });
    } finally {
      setAssisting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lu.trim() || !en.trim()) return;
    onAdd({
      id: `custom-${Date.now()}`,
      chapterId,
      lu: lu.trim(),
      article: article.trim() || undefined,
      gender: gender || undefined,
      pos,
      ipa: ipa.trim() || undefined,
      en: en.trim(),
      exampleLu: exampleLu.trim() || undefined,
      exampleEn: exampleEn.trim() || undefined,
      isCustom: true,
    });
    setLu('');
    setArticle('');
    setGender('');
    setIpa('');
    setEn('');
    setExampleLu('');
    setExampleEn('');
    setAssistNote(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/25" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
            Add Personal Word
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--ink-secondary)]">
                  Luxembourgish *
                </label>
                <button
                  type="button"
                  onClick={handleAutoFill}
                  disabled={!lu.trim() || assisting}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-white disabled:opacity-40"
                  title="Auto-fill IPA, part of speech, and gender using LOD.lu + smart analysis"
                >
                  {assisting ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  Auto-fill
                </button>
              </div>
              <input
                required
                autoFocus
                value={lu}
                onChange={(e) => setLu(e.target.value)}
                placeholder="e.g. Buch, schaffen..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
              {/* One-click Luxembourgish accents */}
              <div className="mt-1.5 flex items-center gap-1">
                <span className="mr-0.5 text-[10px] text-[var(--ink-muted)]">Insert:</span>
                {ACCENTS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setLu((prev) => prev + ch)}
                    className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Article
              </label>
              <input
                value={article}
                onChange={(e) => setArticle(e.target.value)}
                placeholder="de / d’"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          {assistNote && (
            <div
              className={`flex items-start justify-between gap-2 rounded-lg px-3 py-2 text-[11px] leading-snug ${
                assistNote.source === 'lod-api'
                  ? 'bg-[var(--success-soft)] text-[var(--success)]'
                  : 'bg-[var(--accent-soft)] text-[var(--accent)]'
              }`}
            >
              <span>{assistNote.text}</span>
              <a
                href={getLodUrl(lu)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-0.5 font-semibold hover:underline"
              >
                LOD
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              English meaning *
            </label>
            <input
              required
              value={en}
              onChange={(e) => setEn(e.target.value)}
              placeholder="e.g. book"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)]">
                Pronunciation
                <AbbrHint term="ipa" />
              </label>
              <input
                value={ipa}
                onChange={(e) => setIpa(e.target.value)}
                placeholder="e.g. /buːx/"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Chapter
              </label>
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              >
                {CHAPTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.titleLu}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Part of speech
              </label>
              <div className="flex flex-wrap gap-1">
                {(['noun', 'verb', 'phrase', 'adj', 'number', 'other'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      playSelect();
                      setPos(p);
                    }}
                    className={`rounded-full border px-2.5 py-0.5 text-xs ${
                      pos === p
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {pos === 'noun' && (
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)]">
                  Gender
                </label>
                <div className="flex items-center gap-1">
                  {(['m', 'f', 'n', 'pl'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        playSelect();
                        setGender((prev) => (prev === g ? '' : g));
                      }}
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                        gender === g
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                  <AbbrHint term="m" label="?" showIcon={false} />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2">
            <input
              value={exampleLu}
              onChange={(e) => setExampleLu(e.target.value)}
              placeholder="Example sentence in Luxembourgish (optional)"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none"
            />
            <input
              value={exampleEn}
              onChange={(e) => setExampleEn(e.target.value)}
              placeholder="English translation of example (optional)"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Save word
          </button>
        </div>
      </form>
    </div>
  );
};
