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
    <div className="h-full overflow-y-auto px-4 py-5 md:px-10 md:py-6">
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

        <div className="grid grid-cols-1 divide-y divide-[var(--border)] border-t border-[var(--border)] md:grid-cols-2 md:gap-x-10">
          {items.map((item) => (
            <div key={item.lu} className="py-4">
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
              <div className="mt-2 flex items-start justify-between gap-2 border-l-2 border-[var(--border)] pl-3 text-xs text-[var(--ink-muted)]">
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

const VOWELS_AND_ACCENTS = [
  { token: 'a / aa', ipa: '/aː/', hint: 'Open “ah” as in father', example: 'Numm, Dag' },
  { token: 'ä / ää', ipa: '/æː/, /ɛː/', hint: 'Open “e” as in bed / bat', example: 'Kässel, Kaffi' },
  { token: 'e / ee', ipa: '/eː/, /ə/', hint: 'Long “ay” or short unstressed “uh”', example: 'Tee, ech' },
  { token: 'ë', ipa: '/ə/, /ɜ/', hint: 'Central schwa (“uh”), unique signature vowel', example: 'Lëtzebuerg, fënnef' },
  { token: 'é / ée', ipa: '/e/', hint: 'Closed crisp “e” as in café', example: 'Kaffé, Entschëllegt' },
  { token: 'i / ii', ipa: '/iː/, /ɪ/', hint: 'Long “ee” or short “i” as in sit', example: 'Bier, mir' },
  { token: 'o / oo', ipa: '/oː/, /ɔ/', hint: 'Rounded “o” as in go / not', example: 'Moien, Fro' },
  { token: 'u / uu', ipa: '/uː/, /ʊ/', hint: 'Long “oo” as in moon', example: 'Buch, gutt' },
  { token: 'éi', ipa: '/ɜɪ/', hint: 'Diphthong “ey” (very common in A1)', example: 'Wéi, néng, Léierin' },
  { token: 'äi / ei', ipa: '/aɪ/', hint: 'Diphthong “eye” as in my', example: 'Däitsch, säin' },
  { token: 'au', ipa: '/aʊ/', hint: 'Diphthong “ow” as in house', example: 'aus, Haus' },
  { token: 'ou', ipa: '/əʊ/', hint: 'Diphthong “oh-oo” as in go', example: 'frou, zwou' },
  { token: 'ie', ipa: '/iə/', hint: 'Glide “ee-uh”', example: 'sief, Wierder' },
  { token: 'ue', ipa: '/uə/', hint: 'Glide “oo-uh”', example: 'Wuert, Schoul' },
  { token: 'ü / ö / ç', ipa: '/y/, /ø/, /s/', hint: 'Used mainly in French/German loanwords', example: 'Merci, Büro, Fro' },
];

const CONSONANTS = [
  { token: 'ch (front)', ipa: '/ɕ/', hint: 'Soft palatal hiss (like “sh” with flat tongue) after i/e/ë/é/ä', example: 'ech, mech' },
  { token: 'ch (back)', ipa: '/χ/, /x/', hint: 'Throaty raspy sound after a/o/u', example: 'Buch, nach' },
  { token: 'sch', ipa: '/ʃ/', hint: 'English “sh” as in shoe', example: 'Schoul, Lëtzebuergesch' },
  { token: 'sp / st (start)', ipa: '/ʃp/, /ʃt/', hint: '“shp / sht” at the start of a word or syllable', example: 'Sprooch, Stonn' },
  { token: 'v', ipa: '/f/ or /v/', hint: '“f” in native words, “v” in loanwords', example: 'véier, Vëlo' },
  { token: 'w', ipa: '/v/', hint: 'English “v” as in very', example: 'Wéi, Wuert' },
  { token: 'z', ipa: '/ts/', hint: 'Sharp “ts” as in cats', example: 'zwee, zéng' },
  { token: 'g', ipa: '/ɡ/, /ʒ/, /ɕ/', hint: 'Hard “g” at start; soft “ch” at end of word', example: 'gutt, Dag' },
  { token: 'j', ipa: '/j/', hint: 'English “y” as in yes', example: 'Joer, jo' },
  { token: 'ng', ipa: '/ŋ/', hint: 'English “ng” as in sing', example: 'eng, néng' },
  { token: 'r', ipa: '/ʁ/', hint: 'Soft throat “r” (often silent at end of words)', example: 'dräi, Cours' },
];

const NUMBERS_0_20 = [
  { n: '0', lu: 'null' },
  { n: '1', lu: 'eent / een' },
  { n: '2', lu: 'zwee / zwou' },
  { n: '3', lu: 'dräi' },
  { n: '4', lu: 'véier' },
  { n: '5', lu: 'fënnef' },
  { n: '6', lu: 'sechs' },
  { n: '7', lu: 'siwen' },
  { n: '8', lu: 'aacht' },
  { n: '9', lu: 'néng' },
  { n: '10', lu: 'zéng' },
  { n: '11', lu: 'eef' },
  { n: '12', lu: 'zwielef' },
  { n: '13', lu: 'dräizéng' },
  { n: '14', lu: 'véierzéng' },
  { n: '15', lu: 'fofzéng' },
  { n: '16', lu: 'siechzéng' },
  { n: '17', lu: 'siwwenzéng' },
  { n: '18', lu: 'uechtzéng' },
  { n: '19', lu: 'nonzéng' },
  { n: '20', lu: 'zwanzeg' },
];

const NUMBERS_TENS = [
  { n: '30', lu: 'drësseg' },
  { n: '40', lu: 'véierzeg' },
  { n: '50', lu: 'fofzeg' },
  { n: '60', lu: 'sechzeg' },
  { n: '70', lu: 'siwenzeg' },
  { n: '80', lu: 'achtzeg' },
  { n: '90', lu: 'nonzeg' },
  { n: '100', lu: 'honnert' },
];

const COUNTING_RULES = [
  {
    title: '1. Inverted 21–99 Rule (Unit + an + Ten)',
    desc: 'Read the ones digit first, then “an” (or “a” before consonants per Eifeler Regel), then the ten.',
    example: '21 = eenanzwanzeg · 25 = fënnefanzwanzeg · 42 = zweeavéierzeg',
    speak: 'eenanzwanzeg',
  },
  {
    title: '2. Eifeler Regel with “een” (1) & “eng” (a/an)',
    desc: 'Drop the final -n before most consonants (except d, h, n, t, z). Keep -n before vowels and d/h/n/t/z.',
    example: 'een Dag, een Apel · e Buch, e Kaffi · eng Fro (feminine)',
    speak: 'e Buch',
  },
  {
    title: '3. Masculine vs Feminine for 2 (zwee / zwou)',
    desc: 'Use “zwee” for masculine/neuter nouns and counting alone; use “zwou” for feminine nouns.',
    example: 'zwee Kaffien (m) · zwou Froen (f)',
    speak: 'zwou Froen',
  },
  {
    title: '4. Prices, Phone Numbers & Time',
    desc: 'Prices use “Euro” and “Cent”; phone numbers are read in pairs; half-hours point toward the next hour.',
    example: '3,50 € = dräi Euro fofzeg · 09:30 = hallwer zéng',
    speak: 'dräi Euro fofzeg',
  },
];

export const OrthografieView: React.FC = () => {
  return (
    <div className="h-full overflow-y-auto px-4 py-5 md:px-10 md:py-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              Quick Reference
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--ink-primary)]">
              Orthografie 2020, Sounds & Numbers
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Vowels, accents, consonants, spelling rules, and A1 numbers 0–100 with counting rules.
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

        {/* Vowels & Accents Table */}
        <section>
          <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
            Vowels, Accents & Diphthongs
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Core vowel letters and accented combinations you will meet in A1.
          </p>
          <div className="mt-3 overflow-x-auto border-t border-b border-[var(--border)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-2 pr-4">Letter / Group</th>
                  <th className="py-2 pr-4">
                    <span className="inline-flex items-center gap-1">
                      IPA <AbbrHint term="ipa" label="?" showIcon={false} />
                    </span>
                  </th>
                  <th className="py-2 pr-4">How it sounds</th>
                  <th className="py-2">Example</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {VOWELS_AND_ACCENTS.map((row) => (
                  <tr key={row.token}>
                    <td className="py-2.5 pr-4 font-display font-semibold text-[var(--accent)]">
                      {row.token}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[var(--ink-muted)]">
                      {row.ipa}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--ink-secondary)]">
                      {row.hint}
                    </td>
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                        {row.example}
                        <SpeakButton text={row.example.split(',')[0].trim()} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Consonants Table */}
        <section>
          <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
            Consonants & Key Combinations
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Consonant sounds that differ from English spelling.
          </p>
          <div className="mt-3 overflow-x-auto border-t border-b border-[var(--border)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs font-medium text-[var(--ink-muted)]">
                  <th className="py-2 pr-4">Consonant</th>
                  <th className="py-2 pr-4">IPA</th>
                  <th className="py-2 pr-4">How it sounds</th>
                  <th className="py-2">Example</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {CONSONANTS.map((row) => (
                  <tr key={row.token}>
                    <td className="py-2.5 pr-4 font-display font-semibold text-[var(--accent)]">
                      {row.token}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[var(--ink-muted)]">
                      {row.ipa}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--ink-secondary)]">
                      {row.hint}
                    </td>
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                        {row.example}
                        <SpeakButton text={row.example.split(',')[0].trim()} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* A1 Numbers 0–100 & Counting Rules */}
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              A1 Numbers (0–100) & Counting Rules
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Essential numbers for ages, prices, phone numbers, and telling time.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                0 – 20
              </p>
              <div className="grid grid-cols-2 divide-y divide-[var(--border)] border-t border-b border-[var(--border)] sm:grid-cols-3 sm:gap-x-6">
                {NUMBERS_0_20.map((item) => (
                  <div
                    key={item.n}
                    className="flex items-center justify-between gap-2 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-6 tabular-nums text-xs font-semibold text-[var(--ink-muted)]">
                        {item.n}
                      </span>
                      <span className="font-display font-semibold text-[var(--ink-primary)]">
                        {item.lu}
                      </span>
                    </div>
                    <SpeakButton text={item.lu.split('/')[0].trim()} />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Tens (30 – 100)
              </p>
              <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
                {NUMBERS_TENS.map((item) => (
                  <div
                    key={item.n}
                    className="flex items-center justify-between gap-2 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-8 tabular-nums text-xs font-semibold text-[var(--ink-muted)]">
                        {item.n}
                      </span>
                      <span className="font-display font-semibold text-[var(--ink-primary)]">
                        {item.lu}
                      </span>
                    </div>
                    <SpeakButton text={item.lu} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
            {COUNTING_RULES.map((rule) => (
              <div key={rule.title} className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {rule.title}
                  </h3>
                  <SpeakButton text={rule.speak} />
                </div>
                <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                  {rule.desc}
                </p>
                <p className="mt-1 text-xs font-medium text-[var(--accent)]">
                  {rule.example}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Official Orthografie 2020 Notes */}
        <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
          {ORTHOGRAFIE_2020.map((section) => (
            <section key={section.title} className="py-6">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                {section.title}
              </h2>
              <p className="mt-1.5 max-w-[65ch] text-sm text-[var(--ink-secondary)]">
                {section.body}
              </p>
              <div className="mt-4 divide-y divide-[var(--border)] border-t border-[var(--border)]">
                {section.items.map((it) => (
                  <div
                    key={it.token}
                    className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:gap-4"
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
