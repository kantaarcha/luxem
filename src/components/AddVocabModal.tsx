import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { CHAPTERS } from '../data/a1/chapters';
import type { VocabItem } from '../types';

interface AddVocabModalProps {
  open: boolean;
  defaultChapterId: string;
  onClose: () => void;
  onAdd: (item: VocabItem) => void;
}

export const AddVocabModal: React.FC<AddVocabModalProps> = ({
  open,
  defaultChapterId,
  onClose,
  onAdd,
}) => {
  const [lu, setLu] = useState('');
  const [article, setArticle] = useState('');
  const [ipa, setIpa] = useState('');
  const [en, setEn] = useState('');
  const [chapterId, setChapterId] = useState(defaultChapterId);
  const [pos, setPos] = useState<VocabItem['pos']>('noun');
  const [exampleLu, setExampleLu] = useState('');
  const [exampleEn, setExampleEn] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lu.trim() || !en.trim()) return;
    onAdd({
      id: `custom-${Date.now()}`,
      chapterId,
      lu: lu.trim(),
      article: article.trim() || undefined,
      pos,
      ipa: ipa.trim() || undefined,
      en: en.trim(),
      exampleLu: exampleLu.trim() || undefined,
      exampleEn: exampleEn.trim() || undefined,
      isCustom: true,
    });
    setLu('');
    setArticle('');
    setIpa('');
    setEn('');
    setExampleLu('');
    setExampleEn('');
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
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Luxembourgish *
              </label>
              <input
                required
                autoFocus
                value={lu}
                onChange={(e) => setLu(e.target.value)}
                placeholder="e.g. Buch, schaffen..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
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
              <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                IPA / pronunciation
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

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              Part of speech
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(['noun', 'verb', 'phrase', 'adj', 'other'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPos(p)}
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
