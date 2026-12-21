import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { INSTRUCTION_CATEGORIES, INSTRUCTIONS } from '../data/a1/instructions';
import { ORTHOGRAFIE_2020 } from '../data/a1/grammar';
import { SDL_LINKS } from '../data/a1/chapters';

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
            พจนานุกรมคำสั่งโจทย์ในหนังสือ
          </h1>
          <p className="font-thai mt-1.5 text-sm text-[var(--ink-secondary)]">
            รวมคำสั่งที่เจอบ่อยที่สุดในหนังสือ <em>Schwätzt Dir Lëtzebuergesch? A1</em> เพื่อให้อ่านโจทย์เข้าใจได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {INSTRUCTION_CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`font-thai rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                cat === c.id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {c.labelTh}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.lu}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                  {item.lu}
                </h2>
                <span className="text-xs text-[var(--ink-muted)]">
                  {item.pronunciationTh}
                </span>
              </div>
              <p className="font-thai mt-1 text-sm font-semibold text-[var(--accent)]">
                {item.th}{' '}
                <span className="font-latin text-xs font-normal text-[var(--ink-muted)]">
                  ({item.en})
                </span>
              </p>
              <p className="mt-2 border-l-2 border-[var(--border-strong)] pl-3 text-xs text-[var(--ink-muted)]">
                <span className="font-medium text-[var(--ink-secondary)]">
                  {item.exampleLu}
                </span>
                <span className="font-thai block">{item.exampleTh}</span>
              </p>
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
              Orthografie 2020 & การอ่านออกเสียง
            </h1>
            <p className="font-thai mt-1.5 text-sm text-[var(--ink-secondary)]">
              สรุปกฎการสะกดคำและการอ่านที่จำเป็นสำหรับระดับ A1 แบบอ่านเข้าใจง่าย
            </p>
          </div>
          <a
            href={SDL_LINKS.orthografie}
            target="_blank"
            rel="noreferrer"
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-subtle)]"
          >
            อ่านฉบับเต็มบน sdl.inll.lu
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="space-y-4">
          {ORTHOGRAFIE_2020.map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] p-5"
            >
              <h2 className="font-thai text-base font-semibold text-[var(--ink-primary)]">
                {section.title}
              </h2>
              <p className="font-thai mt-1.5 max-w-[65ch] text-sm text-[var(--ink-secondary)]">
                {section.body}
              </p>
              <div className="mt-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)]">
                {section.items.map((it) => (
                  <div
                    key={it.token}
                    className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-baseline sm:gap-4"
                  >
                    <span className="font-display w-36 shrink-0 text-base font-semibold text-[var(--accent)]">
                      {it.token}
                    </span>
                    <span className="font-thai text-sm text-[var(--ink-secondary)]">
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
