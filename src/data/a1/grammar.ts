import type { GrammarPoint } from '../../types';

export const GRAMMAR_POINTS: GrammarPoint[] = [
  // K1
  {
    id: 'g-k1-pronouns-sinn',
    chapterId: 'kapitel-1',
    titleEn: 'Personal pronouns & sinn (to be)',
    titleLu: 'Personalpronomen & sinn',
    explanationEn:
      'Self-introductions in Kapitel 1 rely heavily on sinn. Learn these forms first so dialogues click immediately.',
    bullets: [
      'ech sinn = I am',
      'du bass = you are (informal singular)',
      'hien / si / hatt / et ass = he / she / it is',
      'mir sinn = we are',
      'dir sidd = you are (plural / polite Dir)',
      'si sinn = they are',
    ],
    examples: [
      { lu: 'Ech sinn Anna.', en: 'I am Anna.' },
      { lu: 'Wouhier kommt Dir?', en: 'Where are you from? (polite)', note: 'Notice capital Dir' },
    ],
  },
  {
    id: 'g-k1-present-tense',
    chapterId: 'kapitel-1',
    titleEn: 'Present tense (Präsens) basics',
    titleLu: 'kommen · wunnen · schwätzen',
    explanationEn:
      'Regular verbs end in -en. Drop -en and add the subject ending. Watch out for stem changes on a few high-frequency verbs.',
    bullets: [
      'ech kommen / ech schwätzen',
      'du kënns / du schwätz',
      'hien/si kënnt / schwätzt',
      'mir kommen / mir schwätzen',
      'dir kommt / dir schwätzt',
      'si kommen / si schwätzen',
    ],
    examples: [
      { lu: 'Ech wunnen zu Esch.', en: 'I live in Esch.' },
      { lu: 'Si schwätzt Franséisch.', en: 'She speaks French.' },
    ],
  },

  // K2
  {
    id: 'g-k2-hunn',
    chapterId: 'kapitel-2',
    titleEn: 'The verb hunn (to have)',
    titleLu: 'hunn',
    explanationEn:
      'Used constantly in Kapitel 2 to talk about family members, pets, phone numbers, and age.',
    bullets: [
      'ech hunn (I have)',
      'du hues (you have)',
      'hien / si / et huet (he / she / it has)',
      'mir hunn (we have)',
      'dir hutt (you have)',
      'si hunn (they have)',
    ],
    examples: [
      { lu: 'Ech hunn ee Brudder.', en: 'I have one brother.' },
      { lu: 'Hutt Dir Kanner?', en: 'Do you have children?' },
    ],
  },
  {
    id: 'g-k2-eifeler-regel',
    chapterId: 'kapitel-2',
    titleEn: 'Eifeler Regel (n-rule) — why does -n disappear?',
    titleLu: 'n-Regel',
    explanationEn:
      'A trailing -n is kept ONLY before a vowel (a, e, i, o, u, ä, ë, é) or the consonants d, h, n, t, z. Otherwise drop the -n for smoother speech.',
    bullets: [
      'Mnemonic: “d-h-n-t-z + vowels” → KEEP the -n',
      'Everything else → DROP the -n',
    ],
    examples: [
      { lu: 'e Kaffi (drop n)', en: 'a coffee (K is not in d,h,n,t,z)' },
      { lu: 'en Auto (keep n)', en: 'a car (A is a vowel)' },
      { lu: 'een Dag (keep n)', en: 'one day (D is in d,h,n,t,z)' },
    ],
  },

  // K3
  {
    id: 'g-k3-articles',
    chapterId: 'kapitel-3',
    titleEn: 'Articles & three grammatical genders',
    titleLu: 'den/de · d’ · d’',
    explanationEn:
      'Luxembourgish nouns have three genders: masculine (m), feminine (f), and neuter (n). Always learn the article together with the noun.',
    bullets: [
      'Masculine (m): den / de (indefinite: een / e) — e.g. de Kaffi',
      'Feminine (f): d’ (indefinite: eng) — e.g. d’Zopp',
      'Neuter (n): d’ (indefinite: een / e) — e.g. d’Waasser',
      'Plural (pl): d’ (same as f / n)',
    ],
    examples: [
      { lu: 'Ech bestellen e Kaffi an eng Zopp.', en: 'I am ordering a coffee and a soup.' },
    ],
  },

  // K4
  {
    id: 'g-k4-separable-verbs',
    chapterId: 'kapitel-4',
    titleEn: 'Separable verbs (Trennbare Verben)',
    titleLu: 'opstoen → stinn ... op',
    explanationEn:
      'In daily-routine sentences, separable prefixes like op- split off and move to the very end of the clause, while the main verb stays in position 2 (V2 rule).',
    bullets: [
      'Infinitive: opstoen (op + stoen)',
      'In a sentence: Subject + stinn (conjugated) + time/details + op',
    ],
    examples: [
      { lu: 'Ech stinn all Dag um 7 Auer op.', en: 'I get up at 7 o’clock every day.' },
    ],
  },
  {
    id: 'g-k4-days',
    chapterId: 'kapitel-4',
    titleEn: 'Days of the week',
    titleLu: 'D’Deeg vun der Woch',
    explanationEn: 'Essential for reading schedules and making appointments in Kapitel 4.',
    bullets: [
      'Méindeg (Mon) · Dënschdeg (Tue) · Mëttwoch (Wed)',
      'Donneschdeg (Thu) · Freideg (Fri)',
      'Samschdeg (Sat) · Sonndeg (Sun)',
    ],
    examples: [{ lu: 'E Freideg hunn ech fräi.', en: 'This Friday I am off.' }],
  },

  // WK1
  {
    id: 'g-wk1-checklist',
    chapterId: 'widderhuelung-1',
    titleEn: 'Quick self-check before Kapitel 5',
    explanationEn: 'Try saying these aloud without looking at your notes. If you can, you are ready to move on!',
    bullets: [
      'Introduce yourself: name, origin, and languages spoken',
      'Give your address, phone number, and family members',
      'Order food/drinks and ask for the price',
      'Tell the time and talk about your weekly routine',
    ],
    examples: [
      { lu: 'Moien, ech heeschen ... Ech kommen aus Thailand.', en: 'Hi, my name is... I come from Thailand.' },
    ],
  },

  // K5
  {
    id: 'g-k5-gar',
    chapterId: 'kapitel-5',
    titleEn: 'Expressing likes with gär (and net gär)',
    titleLu: 'gär / net gär',
    explanationEn:
      'Place gär after the conjugated verb to say you enjoy doing an activity. Negate with net gär.',
    bullets: [
      'Like: Verb + gär',
      'Dislike: Verb + net gär',
      'Really like: Verb + ganz gär',
    ],
    examples: [
      { lu: 'Ech kachen gär.', en: 'I like cooking.' },
      { lu: 'Ech lafen net gär.', en: 'I don’t like running.' },
    ],
  },

  // K6
  {
    id: 'g-k6-directions',
    chapterId: 'kapitel-6',
    titleEn: 'Asking and giving directions',
    titleLu: 'Wou ass ...?',
    explanationEn: 'Use the polite imperative Gitt (go) when speaking with strangers.',
    bullets: [
      'Wou ass ...? = Where is ...?',
      'Gitt riichtaus = Go straight ahead',
      'Gitt lénks / riets = Turn left / right',
      'nieft / virun / hannert = next to / in front of / behind',
    ],
    examples: [
      { lu: 'Entschëllegt, wou ass d’Arrêt vum Bus?', en: 'Excuse me, where is the bus stop?' },
    ],
  },

  // WK2
  {
    id: 'g-wk2-summary',
    chapterId: 'widderhuelung-2',
    titleEn: 'A1 completion readiness',
    explanationEn: 'You have reached the end of A1! Review any flashcards marked "Again" and double-check answers on sdl.inll.lu.',
    bullets: [
      'Comfortable listening to A1 dialogues at 1.0x speed',
      'Mastered core verbs: sinn, hunn, goen, kommen',
      'Can read most textbook instructions without a dictionary',
    ],
    examples: [
      { lu: 'Vill Erfolleg weiderhin mam Lëtzebuergesch!', en: 'Best of luck continuing with Luxembourgish!' },
    ],
  },
];

export const ORTHOGRAFIE_2020 = [
  {
    title: 'Three accented vowels to recognize immediately',
    body: 'Luxembourgish uses diacritics to mark clear vowel quality differences:',
    items: [
      { token: 'ë', desc: 'Short schwa / unstressed “uh/er” sound — e.g. Lëtzebuerg, schëlleg' },
      { token: 'é', desc: 'Tense “ay/ee” vowel — e.g. Kéis (cheese), Café, Léisung (solution)' },
      { token: 'ä', desc: 'Open “eh/ae” vowel — e.g. Schwätzt, Äddi, Zäit (time)' },
    ],
  },
  {
    title: 'Eifeler Regel (keeping or dropping trailing -n)',
    body: 'The 2020 spelling update clarifies the n-rule: keep the trailing -n ONLY before a vowel or the consonants d, h, n, t, z.',
    items: [
      { token: 'en Apel', desc: 'Keep n — Apel starts with vowel A' },
      { token: 'e Buch', desc: 'Drop n — B is not in d, h, n, t, z' },
      { token: 'den Train', desc: 'Keep n — T is in d, h, n, t, z' },
      { token: 'de Bus', desc: 'Drop n — B is not in d, h, n, t, z' },
    ],
  },
  {
    title: 'The apostrophe article (d’)',
    body: 'Feminine, neuter, and plural definite nouns take d’ attached right before the noun (learn it together with the noun from A1).',
    items: [
      { token: 'd’Stad', desc: 'the city (often refers to Luxembourg City)' },
      { token: 'd’Sprooch', desc: 'the language' },
      { token: 'd’Kanner', desc: 'the children (plural)' },
    ],
  },
  {
    title: 'Capitalized nouns (like German)',
    body: 'Every noun is capitalized, along with the polite pronoun Dir (you) and Äre/Ären (your).',
    items: [
      { token: 'den Numm', desc: 'the surname/name — capitalized N' },
      { token: 'Dir / Äre', desc: 'Polite you / your — capitalized even mid-sentence' },
    ],
  },
];
