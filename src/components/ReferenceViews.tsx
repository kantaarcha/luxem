import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { INSTRUCTION_CATEGORIES, INSTRUCTIONS } from '../data/a1/instructions';
import { ORTHOGRAFIE_2020 } from '../data/a1/grammar';
import { SDL_LINKS } from '../data/a1/chapters';
import { SpeakButton } from './SpeakButton';
import { AbbrHint } from './AbbrHint';

export const InstructionsView: React.FC = () => {
  const [cat, setCat] = useState<string>('all');

  const items =
    cat === 'all' ? INSTRUCTIONS : INSTRUCTIONS.filter((i) => i.category === cat);

  return (
    <div className="h-full overflow-y-auto px-6 py-6 md:px-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="border-b border-[var(--border)] pb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Instruction Decoder
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--ink-primary)]">
            Textbook Exercise Commands
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-[var(--ink-secondary)]">
            <span>
              Common Luxembourgish instructions from <em>Schwätzt Dir Lëtzebuergesch? A1</em> decoded into plain English.
            </span>
            <AbbrHint term="ipa" label="IPA" />
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {INSTRUCTION_CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                cat === c.id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {c.labelEn}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.lu}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                    {item.lu}
                  </h2>
                  <SpeakButton text={item.lu} />
                </div>
                {item.ipa && (
                  <span className="text-xs text-[var(--ink-muted)]">
                    {item.ipa}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-semibold text-[var(--accent)]">
                {item.en}
              </p>
              <div className="mt-2 flex items-start justify-between gap-2 border-l-2 border-[var(--border-strong)] pl-3 text-xs text-[var(--ink-muted)]">
                <div>
                  <span className="font-medium text-[var(--ink-secondary)]">
                    {item.exampleLu}
                  </span>
                  <span className="block">{item.exampleEn}</span>
                </div>
                <SpeakButton text={item.exampleLu} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const OrthografieView: React.FC = () => {
  return (
    <div className="h-full overflow-y-auto px-6 py-6 md:px-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              Quick Reference
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--ink-primary)]">
              Orthografie 2020 & Spelling
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Key pronunciation and spelling rules needed to read A1 texts smoothly.
            </p>
          </div>
          <a
            href={SDL_LINKS.orthografie}
            target="_blank"
            rel="noreferrer"
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-subtle)]"
          >
            Official guide on sdl.inll.lu
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="space-y-4">
          {ORTHOGRAFIE_2020.map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5"
            >
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                {section.title}
              </h2>
              <p className="mt-1.5 max-w-[65ch] text-sm text-[var(--ink-secondary)]">
                {section.body}
              </p>
              <div className="mt-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]">
                {section.items.map((it) => (
                  <div
                    key={it.token}
                    className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="flex w-44 shrink-0 items-center gap-1.5">
                      <span className="font-display text-base font-semibold text-[var(--accent)]">
                        {it.token}
                      </span>
                      {it.token.length > 1 && <SpeakButton text={it.token} />}
                    </div>
                    <span className="text-sm text-[var(--ink-secondary)]">
                      {it.desc}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
