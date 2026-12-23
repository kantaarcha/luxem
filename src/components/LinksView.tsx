import React from 'react';
import {
  ExternalLink,
  Headphones,
  FileText,
  BookOpen,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { CHAPTERS, SDL_LINKS } from '../data/a1/chapters';

export const LinksView: React.FC = () => {
  return (
    <div className="h-full overflow-y-auto px-4 py-5 md:px-10 md:py-6">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Header */}
        <div className="border-b border-[var(--border)] pb-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            Links & Downloads
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--ink-primary)]">
            Books, CD Audio & Supplementary Sheets
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-secondary)]">
            Official download pages for <em>Schwätzt Dir Lëtzebuergesch? – Niveau A1</em> on{' '}
            <a
              href={SDL_LINKS.home}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              sdl.inll.lu
            </a>
            , plus dictionaries and official Luxembourgish speech tools.
          </p>
        </div>

        {/* Official portal & textbook resources */}
        <section>
          <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
            Official INLL Portal & Book Resources
          </h2>
          <div className="mt-3 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {[
              {
                icon: BookOpen,
                title: 'sdl.inll.lu — Main Book Selector',
                desc: 'Official companion website for A1, A2, B1, and B2 editions.',
                url: SDL_LINKS.home,
              },
              {
                icon: Headphones,
                title: 'Niveau A1 Overview (2017/2018/2020/2021)',
                desc: 'Index of all 6 chapters, 2 review chapters, CD audio, answer keys (Léisungen), and supplementary sheets (Zousazmaterial).',
                url: SDL_LINKS.a1Home,
              },
              {
                icon: FileText,
                title: 'Orthografie 2020 Guide',
                desc: 'Official 2020 Luxembourgish spelling update reference from INLL.',
                url: SDL_LINKS.orthografie,
              },
              {
                icon: CheckCircle2,
                title: 'Commentaire zum Buch',
                desc: 'Official notes, errata, and updates for the A1 textbook.',
                url: SDL_LINKS.commentaire,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-4 py-3.5 transition hover:bg-[var(--bg-subtle)]/60 sm:px-2"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[var(--ink-muted)] group-hover:text-[var(--accent)]" />
                </a>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-[var(--ink-muted)]">
            Note: The main printed/PDF textbook is copyrighted by INLL and is not hosted freely on{' '}
            <span className="font-medium">sdl.inll.lu</span>. Once you have your personal PDF and downloaded chapter MP3s, load them locally inside any chapter workspace.
          </p>
        </section>

        {/* Per-chapter Audio / CD, Answer Keys & Supplementary Sheets */}
        <section>
          <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
            Per-Chapter Downloads (CD Audio, Sheets & Answer Keys)
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Each link opens the official chapter page with <strong>Audiomaterial</strong> (listen & download),{' '}
            <strong>Zousazmaterial</strong> (supplementary PDF sheets), and <strong>Léisungen</strong> (textbook solutions).
          </p>

          <div className="mt-3 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {CHAPTERS.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`w-11 shrink-0 rounded-md py-0.5 text-center text-xs font-semibold tabular-nums ${
                      ch.isReview
                        ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                        : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    }`}
                  >
                    {ch.code}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                      <span className="font-display font-semibold">{ch.titleLu}</span>
                      <span className="ml-2 text-xs text-[var(--ink-secondary)]">
                        — {ch.titleEn}
                      </span>
                    </p>
                    <p className="text-xs tabular-nums text-[var(--ink-muted)]">
                      {ch.audioRange} · Audio, Zousazmaterial & Léisungen
                    </p>
                  </div>
                </div>

                <a
                  href={ch.sdlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-1 text-xs font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)] sm:self-auto"
                >
                  <Headphones className="h-3.5 w-3.5" />
                  Open downloads
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Dictionaries & Official Speech Tools */}
        <section>
          <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
            Dictionaries & Luxembourgish Speech Tools
          </h2>
          <div className="mt-3 divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {[
              {
                icon: BookOpen,
                title: 'LOD.lu — Lëtzebuerger Online Dictionnaire',
                desc: 'Official national dictionary with English definitions, IPA, verb conjugations, and human native audio.',
                url: 'https://lod.lu/en/',
              },
              {
                icon: Sparkles,
                title: 'Sproochmaschinn.lu — Official ZLS AI Speech',
                desc: 'Free Luxembourgish text-to-speech (Liesmaschinn) and speech-to-text (Schreifmaschinn) by ZLS.',
                url: 'https://sproochmaschinn.lu/',
              },
              {
                icon: FileText,
                title: 'Spellchecker.lu',
                desc: 'Check Luxembourgish spelling and Orthografie 2020 rules before writing exercises.',
                url: 'https://spellchecker.lu/',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-4 py-3.5 transition hover:bg-[var(--bg-subtle)]/60 sm:px-2"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[var(--ink-muted)] group-hover:text-[var(--accent)]" />
                </a>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
