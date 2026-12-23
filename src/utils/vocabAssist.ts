import type { VocabItem } from '../types';
import {
  cleanSingleTerm,
  generateLemmaCandidates,
  getCachedLodArticleId,
  queryLodApiIds,
  resolveLemma,
  setCachedLodArticleId,
  toLodArticleId,
  toLodSlug,
} from './tts';
import {
  extractLodEnglishMeanings,
  extractLodExample,
  extractLodIpa,
  extractLodPosRaw,
  isProperNounToken,
} from './lodHelpers';

export interface VocabSuggestion {
  lu?: string;
  article?: string;
  gender?: VocabItem['gender'];
  pos?: VocabItem['pos'];
  ipa?: string;
  en?: string;
  exampleLu?: string;
  exampleEn?: string;
  linkedAudioId?: string;
  source: 'lod-api' | 'builtin-dict' | 'wiktionary' | 'live-translate' | 'smart-estimate';
  note: string;
}

export function normalizeForDuplicateCheck(raw: string): string {
  return cleanSingleTerm(raw)
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function findDuplicateVocab(
  inputLu: string,
  existingVocab: VocabItem[],
  excludeId?: string
): VocabItem | null {
  const target = normalizeForDuplicateCheck(inputLu);
  const targetLemma = resolveLemma(inputLu);
  if (!target) return null;

  for (const item of existingVocab) {
    if (excludeId && item.id === excludeId) continue;
    const itemNorm = normalizeForDuplicateCheck(item.lu);
    const itemLemma = resolveLemma(item.lu);
    if (itemNorm === target || (targetLemma && itemLemma === targetLemma)) {
      return item;
    }

    if (item.lu.includes('/')) {
      const parts = item.lu.split('/').map((p) => normalizeForDuplicateCheck(p));
      const partLemmas = item.lu.split('/').map((p) => resolveLemma(p));
      if (parts.includes(target) || (targetLemma && partLemmas.includes(targetLemma))) {
        return item;
      }
    }
  }
  return null;
}

/**
 * Curated offline A1 reference dictionary aligned with LOD.lu (POS, gender, IPA, EN meaning, examples).
 * Guarantees Fro, Kapitel, Cours, Lëtzebuergesch, etc. NEVER fail or force manual lookup.
 */
export const A1_BUILTIN_REF: Record<
  string,
  Omit<VocabSuggestion, 'source' | 'note'>
> = {
  // Textbook & classroom essentials (explicitly reported words!)
  fro: {
    lu: 'Fro',
    article: 'd’',
    gender: 'f',
    pos: 'noun',
    ipa: '/fʀoː/',
    en: 'question',
    exampleLu: 'Hutt Dir eng Fro?',
    exampleEn: 'Do you have a question?',
  },
  kapitel: {
    lu: 'Kapitel',
    article: 'd’',
    gender: 'n',
    pos: 'noun',
    ipa: '/kaˈpitəl/',
    en: 'chapter',
    exampleLu: 'Mir sinn am Kapitel 1.',
    exampleEn: 'We are in Chapter 1.',
  },
  cours: {
    lu: 'Cours',
    article: 'de',
    gender: 'm',
    pos: 'noun',
    ipa: '/kuːɐ/',
    en: 'course / class / lesson',
    exampleLu: 'Ech ginn an de Lëtzebuergeschcours.',
    exampleEn: 'I go to the Luxembourgish course.',
  },
  lëtzebuergesch: {
    lu: 'lëtzebuergesch',
    pos: 'adj',
    ipa: '/ˈlətsəbuɐɡəʃ/',
    en: 'Luxembourgish (adj.); also noun: the Luxembourgish language',
    exampleLu: 'Lëtzebuergesch ass eng flott Sprooch.',
    exampleEn: 'Luxembourgish is a nice language.',
  },
  lëtzebuerg: {
    lu: 'Lëtzebuerg',
    pos: 'noun',
    ipa: '/ˈlətsəbuɐɕ/',
    en: 'Luxembourg',
    exampleLu: 'Ech wunnen zu Lëtzebuerg.',
    exampleEn: 'I live in Luxembourg.',
  },
  text: {
    lu: 'Text',
    article: 'den',
    gender: 'm',
    pos: 'noun',
    ipa: '/tɛkst/',
    en: 'text',
    exampleLu: 'Liest den Text.',
    exampleEn: 'Read the text.',
  },
  bild: {
    lu: 'Bild',
    article: 'd’',
    gender: 'n',
    pos: 'noun',
    ipa: '/bilt/',
    en: 'picture / image',
    exampleLu: 'Kuckt d’Bild op der Säit.',
    exampleEn: 'Look at the picture on the page.',
  },
  säit: {
    lu: 'Säit',
    article: 'd’',
    gender: 'f',
    pos: 'noun',
    ipa: '/zɑɪt/',
    en: 'page / side',
    exampleLu: 'Maacht d’Säit zéng op.',
    exampleEn: 'Open to page ten.',
  },
  dialog: {
    lu: 'Dialog',
    article: 'den',
    gender: 'm',
    pos: 'noun',
    ipa: '/diːaˈloːk/',
    en: 'dialogue',
    exampleLu: 'Lauschtert den Dialog.',
    exampleEn: 'Listen to the dialogue.',
  },
  exercice: {
    lu: 'Exercice',
    article: 'den',
    gender: 'm',
    pos: 'noun',
    ipa: '/ɛɡzɛɐˈsis/',
    en: 'exercise',
    exampleLu: 'Maacht den Exercice zwee.',
    exampleEn: 'Do exercise two.',
  },
  léisung: {
    lu: 'Léisung',
    article: 'd’',
    gender: 'f',
    pos: 'noun',
    ipa: '/ˈleːzuŋ/',
    en: 'solution / answer key',
    exampleLu: 'D’Léisung ass op der Websäit.',
    exampleEn: 'The solution is on the website.',
  },
  beispill: {
    lu: 'Beispill',
    article: 'd’',
    gender: 'n',
    pos: 'noun',
    ipa: '/ˈbɑɪʃpil/',
    en: 'example',
    exampleLu: 'Hei ass e Beispill.',
    exampleEn: 'Here is an example.',
  },
  saz: {
    lu: 'Saz',
    article: 'de',
    gender: 'm',
    pos: 'noun',
    ipa: '/zaːts/',
    en: 'sentence',
    exampleLu: 'Schreift e kuerze Saz.',
    exampleEn: 'Write a short sentence.',
  },
  wuert: {
    lu: 'Wuert',
    article: 'd’',
    gender: 'n',
    pos: 'noun',
    ipa: '/vuɐt/',
    en: 'word (pl. Wierder)',
    exampleLu: 'Wat heescht dat Wuert?',
    exampleEn: 'What does that word mean?',
  },
  äntwert: {
    lu: 'Äntwert',
    article: 'd’',
    gender: 'f',
    pos: 'noun',
    ipa: '/ˈɛntvɐt/',
    en: 'answer / reply',
    exampleLu: 'Dat ass déi richteg Äntwert.',
    exampleEn: 'That is the right answer.',
  },
  buch: {
    lu: 'Buch',
    article: 'd’',
    gender: 'n',
    pos: 'noun',
    ipa: '/buːx/',
    en: 'book',
    exampleLu: 'Ech liesen e gutt Buch.',
    exampleEn: 'I am reading a good book.',
  },
  auto: {
    lu: 'Auto',
    article: 'den',
    gender: 'm',
    pos: 'noun',
    ipa: '/ˈɑʊto/',
    en: 'car',
    exampleLu: 'Hien huet en neien Auto.',
    exampleEn: 'He has a new car.',
  },
  haus: {
    lu: 'Haus',
    article: 'd’',
    gender: 'n',
    pos: 'noun',
    ipa: '/hɑʊs/',
    en: 'house',
    exampleLu: 'D’Haus ass grouss.',
    exampleEn: 'The house is big.',
  },
  stad: {
    lu: 'Stad',
    article: 'd’',
    gender: 'f',
    pos: 'noun',
    ipa: '/ʃtaːt/',
    en: 'city / town',
    exampleLu: 'Ech fueren an d’Stad.',
    exampleEn: 'I am going to the city.',
  },
  land: {
    lu: 'Land',
    article: 'd’',
    gender: 'n',
    pos: 'noun',
    ipa: '/lant/',
    en: 'country / countryside',
    exampleLu: 'Lëtzebuerg ass e klengt Land.',
    exampleEn: 'Luxembourg is a small country.',
  },
  schoul: {
    lu: 'Schoul',
    article: 'd’',
    gender: 'f',
    pos: 'noun',
    ipa: '/ʃuːl/',
    en: 'school',
    exampleLu: 'D’Kanner ginn an d’Schoul.',
    exampleEn: 'The children go to school.',
  },
  frënd: {
    lu: 'Frënd',
    article: 'de',
    gender: 'm',
    pos: 'noun',
    ipa: '/fʀənt/',
    en: 'friend (male)',
    exampleLu: 'Dat ass mäi Frënd.',
    exampleEn: 'That is my friend.',
  },
  frëndin: {
    lu: 'Frëndin',
    article: 'd’',
    gender: 'f',
    pos: 'noun',
    ipa: '/ˈfʀəndin/',
    en: 'friend (female)',
  },
  zäit: {
    lu: 'Zäit',
    article: 'd’',
    gender: 'f',
    pos: 'noun',
    ipa: '/tsɑɪt/',
    en: 'time',
    exampleLu: 'Hues du haut Zäit?',
    exampleEn: 'Do you have time today?',
  },
  kand: { lu: 'Kand', article: 'd’', gender: 'n', pos: 'noun', ipa: '/kant/', en: 'child' },
  kanner: { lu: 'Kanner', article: 'd’', gender: 'pl', pos: 'noun', ipa: '/ˈkanɐ/', en: 'children' },
  mann: { lu: 'Mann', article: 'de', gender: 'm', pos: 'noun', ipa: '/man/', en: 'man / husband' },
  fra: { lu: 'Fra', article: 'd’', gender: 'f', pos: 'noun', ipa: '/fʀaː/', en: 'woman / wife' },
  proff: { lu: 'Proff', article: 'de', gender: 'm', pos: 'noun', ipa: '/pʀof/', en: 'teacher / professor' },
  student: { lu: 'Student', article: 'de', gender: 'm', pos: 'noun', ipa: '/ʃtuˈdɛnt/', en: 'student (m)' },
  // Common verbs
  léieren: {
    lu: 'léieren',
    pos: 'verb',
    ipa: '/ˈleːɪɐən/',
    en: 'to learn / to study',
    exampleLu: 'Ech léieren Lëtzebuergesch.',
    exampleEn: 'I am learning Luxembourgish.',
  },
  liesen: { lu: 'liesen', pos: 'verb', ipa: '/ˈliːzən/', en: 'to read' },
  schreiwen: { lu: 'schreiwen', pos: 'verb', ipa: '/ˈʃʀɑɪvən/', en: 'to write' },
  kachen: { lu: 'kachen', pos: 'verb', ipa: '/ˈkaxən/', en: 'to cook' },
  lafen: { lu: 'lafen', pos: 'verb', ipa: '/ˈlaːfən/', en: 'to run' },
  kafen: { lu: 'kafen', pos: 'verb', ipa: '/ˈkaːfən/', en: 'to buy' },
  verstoen: {
    lu: 'verstoen',
    pos: 'verb',
    ipa: '/fɛɐˈʃtoːən/',
    en: 'to understand',
    exampleLu: 'Ech verstinn net.',
    exampleEn: 'I do not understand.',
  },
  froen: { lu: 'froen', pos: 'verb', ipa: '/ˈfʀoːən/', en: 'to ask' },
  äntweren: { lu: 'äntweren', pos: 'verb', ipa: '/ˈɛntvɐən/', en: 'to answer' },
  kucken: { lu: 'kucken', pos: 'verb', ipa: '/ˈkukən/', en: 'to look / to watch' },
  maachen: { lu: 'maachen', pos: 'verb', ipa: '/ˈmaːxən/', en: 'to do / to make' },
  sinn: { lu: 'sinn', pos: 'verb', ipa: '/zin/', en: 'to be' },
  hunn: { lu: 'hunn', pos: 'verb', ipa: '/hun/', en: 'to have' },
  goen: { lu: 'goen', pos: 'verb', ipa: '/ˈɡoːən/', en: 'to go' },
  // Common adjectives
  gutt: { lu: 'gutt', pos: 'adj', ipa: '/ɡut/', en: 'good / well' },
  frou: { lu: 'frou', pos: 'adj', ipa: '/fʀuː/', en: 'happy / glad' },
  grouss: { lu: 'grouss', pos: 'adj', ipa: '/ɡʀuːs/', en: 'big / tall' },
  kleng: { lu: 'kleng', pos: 'adj', ipa: '/klæŋ/', en: 'small / short' },
  schéin: { lu: 'schéin', pos: 'adj', ipa: '/ʃeɪn/', en: 'beautiful / nice' },
  flott: { lu: 'flott', pos: 'adj', ipa: '/flot/', en: 'nice / cool / great' },
  séier: { lu: 'séier', pos: 'adj', ipa: '/ˈzeːɪɐ/', en: 'fast / quickly' },
  lues: { lu: 'lues', pos: 'adj', ipa: '/luːəs/', en: 'slow / quietly' },
  nei: { lu: 'nei', pos: 'adj', ipa: '/nɑɪ/', en: 'new' },
  al: { lu: 'al', pos: 'adj', ipa: '/aːl/', en: 'old' },
  deier: { lu: 'deier', pos: 'adj', ipa: '/ˈdɑɪɐ/', en: 'expensive' },
  bëlleg: { lu: 'bëlleg', pos: 'adj', ipa: '/ˈbələɕ/', en: 'cheap' },
  richteg: { lu: 'richteg', pos: 'adj', ipa: '/ˈʀiɕtəɕ/', en: 'right / correct / true' },
  falsch: { lu: 'falsch', pos: 'adj', ipa: '/falʃ/', en: 'wrong / false' },
  kalt: { lu: 'kalt', pos: 'adj', ipa: '/kalt/', en: 'cold' },
  waarm: { lu: 'waarm', pos: 'adj', ipa: '/vaːm/', en: 'warm' },
  // Food & everyday nouns
  apel: { lu: 'Apel', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈaːpəl/', en: 'apple' },
  téi: { lu: 'Téi', article: 'den', gender: 'm', pos: 'noun', ipa: '/teɪ/', en: 'tea' },
  béier: { lu: 'Béier', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈbeːɪɐ/', en: 'beer' },
  wäin: { lu: 'Wäin', article: 'de', gender: 'm', pos: 'noun', ipa: '/vɑɪn/', en: 'wine' },
  zopp: { lu: 'Zopp', article: 'd’', gender: 'f', pos: 'noun', ipa: '/tsop/', en: 'soup' },
  zalot: { lu: 'Zalot', article: 'd’', gender: 'f', pos: 'noun', ipa: '/tsaˈloːt/', en: 'salad' },
  geld: { lu: 'Geld', article: 'd’', gender: 'n', pos: 'noun', ipa: '/ɡɛlt/', en: 'money' },
  buttek: { lu: 'Buttek', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈbutək/', en: 'shop / store' },
  dokter: { lu: 'Dokter', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈdoktɐ/', en: 'doctor' },
  hotel: { lu: 'Hotel', article: 'den', gender: 'm', pos: 'noun', ipa: '/hoˈtɛl/', en: 'hotel' },
  restaurant: { lu: 'Restaurant', article: 'de', gender: 'm', pos: 'noun', ipa: '/ʀɛstoˈʀɑ̃ː/', en: 'restaurant' },
  fliger: { lu: 'Fliger', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈfliːɡɐ/', en: 'airplane' },
  zëmmer: { lu: 'Zëmmer', article: 'd’', gender: 'n', pos: 'noun', ipa: '/ˈtsəmɐ/', en: 'room' },
  buedzëmmer: { lu: 'Buedzëmmer', article: 'd’', gender: 'n', pos: 'noun', ipa: '/ˈbuːətˌtsəmɐ/', en: 'bathroom' },
  schlofzëmmer: { lu: 'Schlofzëmmer', article: 'd’', gender: 'n', pos: 'noun', ipa: '/ˈʃloːfˌtsəmɐ/', en: 'bedroom' },
  // Days of the week
  méindeg: { lu: 'Méindeg', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈmeɪndəɕ/', en: 'Monday' },
  dënschdeg: { lu: 'Dënschdeg', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈdənʃdəɕ/', en: 'Tuesday' },
  mëttwoch: { lu: 'Mëttwoch', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈmətvox/', en: 'Wednesday' },
  donneschdeg: { lu: 'Donneschdeg', article: 'den', gender: 'm', pos: 'noun', ipa: '/ˈdonəʃdəɕ/', en: 'Thursday' },
  freideg: { lu: 'Freideg', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈfʀɑɪdəɕ/', en: 'Friday' },
  samschdeg: { lu: 'Samschdeg', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈzamʃdəɕ/', en: 'Saturday' },
  sonndeg: { lu: 'Sonndeg', article: 'de', gender: 'm', pos: 'noun', ipa: '/ˈzondəɕ/', en: 'Sunday' },
  // Numbers 0–10
  null: { lu: 'null', pos: 'number', ipa: '/nul/', en: 'zero' },
  een: { lu: 'een', pos: 'number', ipa: '/eːn/', en: 'one' },
  zwee: { lu: 'zwee', pos: 'number', ipa: '/tsveː/', en: 'two' },
  dräi: { lu: 'dräi', pos: 'number', ipa: '/dʀɑɪ/', en: 'three' },
  véier: { lu: 'véier', pos: 'number', ipa: '/ˈfeːɪɐ/', en: 'four' },
  fënnef: { lu: 'fënnef', pos: 'number', ipa: '/ˈfənəf/', en: 'five' },
  sechs: { lu: 'sechs', pos: 'number', ipa: '/zɛks/', en: 'six' },
  siwen: { lu: 'siwen', pos: 'number', ipa: '/ˈziːvən/', en: 'seven' },
  aacht: { lu: 'aacht', pos: 'number', ipa: '/aːxt/', en: 'eight' },
  néng: { lu: 'néng', pos: 'number', ipa: '/neŋ/', en: 'nine' },
  zéng: { lu: 'zéng', pos: 'number', ipa: '/tseŋ/', en: 'ten' },
  // Essential A1 prepositions, pronouns, question words & function words
  op: {
    lu: 'op',
    pos: 'other',
    ipa: '/op/',
    en: 'on / at / onto / open',
    exampleLu: 'D’Buch läit op dem Dësch.',
    exampleEn: 'The book is on the table.',
  },
  an: {
    lu: 'an',
    pos: 'other',
    ipa: '/an/',
    en: 'in / into / and',
    exampleLu: 'Ech wunnen an der Stad.',
    exampleEn: 'I live in the city.',
  },
  am: {
    lu: 'am',
    pos: 'other',
    ipa: '/am/',
    en: 'in the / at the (an + dem)',
    exampleLu: 'Mir sinn am Cours.',
    exampleEn: 'We are in the class.',
  },
  aus: {
    lu: 'aus',
    pos: 'other',
    ipa: '/ɑʊs/',
    en: 'from / out of',
    exampleLu: 'Ech kommen aus Thailand.',
    exampleEn: 'I come from Thailand.',
  },
  zu: {
    lu: 'zu',
    pos: 'other',
    ipa: '/tsu/',
    en: 'in / at / to (cities & countries)',
    exampleLu: 'Ech wunnen zu Lëtzebuerg.',
    exampleEn: 'I live in Luxembourg.',
  },
  mat: { lu: 'mat', pos: 'other', ipa: '/mat/', en: 'with' },
  fir: { lu: 'fir', pos: 'other', ipa: '/fiɐ/', en: 'for' },
  vun: { lu: 'vun', pos: 'other', ipa: '/fun/', en: 'of / from' },
  bei: { lu: 'bei', pos: 'other', ipa: '/bɑɪ/', en: 'at / near / by' },
  no: { lu: 'no', pos: 'other', ipa: '/noː/', en: 'after / toward / closer' },
  iwwer: { lu: 'iwwer', pos: 'other', ipa: '/ˈivɐ/', en: 'over / about / across' },
  ënner: { lu: 'ënner', pos: 'other', ipa: '/ˈənɐ/', en: 'under / below' },
  nieft: { lu: 'nieft', pos: 'other', ipa: '/niəft/', en: 'next to / beside' },
  tëscht: { lu: 'tëscht', pos: 'other', ipa: '/təʃt/', en: 'between' },
  virun: { lu: 'virun', pos: 'other', ipa: '/ˈfiːʀun/', en: 'in front of / before' },
  hannert: { lu: 'hannert', pos: 'other', ipa: '/ˈhanɐt/', en: 'behind' },
  ech: { lu: 'ech', pos: 'other', ipa: '/əɕ/', en: 'I' },
  du: { lu: 'du', pos: 'other', ipa: '/du/', en: 'you (informal singular)' },
  hien: { lu: 'hien', pos: 'other', ipa: '/hiən/', en: 'he' },
  si: { lu: 'si', pos: 'other', ipa: '/zi/', en: 'she / they' },
  et: { lu: 'et', pos: 'other', ipa: '/ət/', en: 'it' },
  mir: { lu: 'mir', pos: 'other', ipa: '/miɐ/', en: 'we' },
  dir: { lu: 'dir', pos: 'other', ipa: '/diɐ/', en: 'you (plural / formal)' },
  wéi: { lu: 'wéi', pos: 'other', ipa: '/veɪ/', en: 'how / as / like' },
  wat: { lu: 'wat', pos: 'other', ipa: '/vat/', en: 'what' },
  wou: { lu: 'wou', pos: 'other', ipa: '/vuː/', en: 'where' },
  wéini: { lu: 'wéini', pos: 'other', ipa: '/ˈveɪni/', en: 'when' },
  wien: { lu: 'wien', pos: 'other', ipa: '/viən/', en: 'who' },
  firwat: { lu: 'firwat', pos: 'other', ipa: '/fiɐˈvat/', en: 'why' },
  net: { lu: 'net', pos: 'other', ipa: '/nət/', en: 'not' },
  awer: { lu: 'awer', pos: 'other', ipa: '/ˈaːvɐ/', en: 'but' },
  well: { lu: 'well', pos: 'other', ipa: '/vɛl/', en: 'because' },
  och: { lu: 'och', pos: 'other', ipa: '/ox/', en: 'also / too' },
  schonn: { lu: 'schonn', pos: 'other', ipa: '/ʃon/', en: 'already' },
  nach: { lu: 'nach', pos: 'other', ipa: '/naːx/', en: 'still / yet / else' },
  nëmmen: { lu: 'nëmmen', pos: 'other', ipa: '/ˈnəmən/', en: 'only' },
  vill: { lu: 'vill', pos: 'other', ipa: '/fil/', en: 'much / many / a lot' },
  wéineg: { lu: 'wéineg', pos: 'other', ipa: '/ˈveɪnəɕ/', en: 'little / few' },
  hei: { lu: 'hei', pos: 'other', ipa: '/hɑɪ/', en: 'here' },
  do: { lu: 'do', pos: 'other', ipa: '/doː/', en: 'there' },
  haut: { lu: 'haut', pos: 'other', ipa: '/hɑʊt/', en: 'today' },
  muer: { lu: 'muer', pos: 'other', ipa: '/muɐ/', en: 'tomorrow' },
  gëschter: { lu: 'gëschter', pos: 'other', ipa: '/ˈɡəʃtɐ/', en: 'yesterday' },
};

/**
 * Refined Luxembourgish IPA estimator aligned closely with LOD.lu transcription conventions.
 */
export function estimateLuxembourgishIpa(raw: string): string {
  const cleaned = cleanSingleTerm(raw.split('/')[0] ?? raw).toLowerCase();
  if (!cleaned) return '';

  let s = cleaned;
  const rules: Array<[RegExp, string]> = [
    [/éier/g, 'eːɪɐ'],
    [/iéier/g, 'iːɐ'],
    [/uerg/g, 'uɐɡ'],
    [/uert/g, 'uɐt'],
    [/uer/g, 'uɐ'],
    [/éi/g, 'eɪ'],
    [/äi/g, 'ɑɪ'],
    [/ei/g, 'ɑɪ'],
    [/au/g, 'ɑʊ'],
    [/ou/g, 'uː'],
    [/eu/g, 'ɔɪ'],
    [/ie/g, 'iː'],
    [/sch/g, 'ʃ'],
    [/sp(?=[aeiouäëéöü])/g, 'ʃp'],
    [/st(?=[aeiouäëéöü])/g, 'ʃt'],
    [/ng/g, 'ŋ'],
    [/ch(?=[eëéäi])/g, 'ɕ'],
    [/ch/g, 'x'],
    [/ck/g, 'k'],
    [/tz/g, 'ts'],
    [/ss/g, 's'],
    [/er$/g, 'ɐ'],
    [/eg$/g, 'əɕ'],
    [/ë/g, 'ə'],
    [/é/g, 'eː'],
    [/ä/g, 'ɛ'],
    [/ö/g, 'ø'],
    [/ü/g, 'y'],
    [/z/g, 'ts'],
    [/w/g, 'v'],
    [/v/g, 'f'],
    [/r/g, 'ʀ'],
    [/^s(?=[aeiouäëéöü])/g, 'z'],
  ];

  for (const [pattern, replacement] of rules) {
    s = s.replace(pattern, replacement);
  }

  return `/${s}/`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function cleanGlossForSentence(en: string | undefined): string | undefined {
  if (!en) return undefined;
  const cleaned = en
    .replace(/\([^)]*\)/g, '')
    .replace(/^to\s+/i, '')
    .split(/[;,/]/)[0]
    .replace(/[.!?]+$/g, '')
    .trim();
  return cleaned || undefined;
}

function buildStarterExample(
  word: string,
  pos: VocabItem['pos'] | undefined,
  article: string | undefined,
  en: string | undefined,
  variantIndex = 0
): { exampleLu?: string; exampleEn?: string } {
  const cleanWord = word.split('/')[0]?.trim() || word;
  if (!cleanWord) return {};
  const lower = cleanWord.toLowerCase();
  const shortEn = cleanGlossForSentence(en);

  const pick = <T,>(items: T[]): T =>
    items[(hashString(lower) + Math.max(0, variantIndex)) % items.length];

  if (pos === 'noun') {
    const art = article ? `${article}${article.endsWith('’') ? '' : ' '}` : '';
    const capArt = art
      ? `${art[0].toUpperCase()}${art.slice(1)}`
      : '';
    return pick([
      {
        exampleLu: `Wou ass ${art}${cleanWord}?`,
        exampleEn: shortEn ? `Where is the ${shortEn}?` : undefined,
      },
      {
        exampleLu: `Ech sichen ${art}${cleanWord}.`,
        exampleEn: shortEn ? `I am looking for the ${shortEn}.` : undefined,
      },
      {
        exampleLu: `Kuckt emol ${art}${cleanWord}!`,
        exampleEn: shortEn ? `Look at the ${shortEn}!` : undefined,
      },
      {
        exampleLu: `Kanns du mir ${art}${cleanWord} weisen?`,
        exampleEn: shortEn ? `Can you show me the ${shortEn}?` : undefined,
      },
      {
        exampleLu: `${capArt}${cleanWord} ass hei ganz wichteg.`,
        exampleEn: shortEn ? `The ${shortEn} is very important here.` : undefined,
      },
      {
        exampleLu: `Mir brauchen nach ${art}${cleanWord}.`,
        exampleEn: shortEn ? `We still need the ${shortEn}.` : undefined,
      },
      {
        exampleLu: `Op der Säit geet et ëm ${art}${cleanWord}.`,
        exampleEn: shortEn ? `This page is about the ${shortEn}.` : undefined,
      },
    ]);
  }

  if (pos === 'verb') {
    // Modal verbs + infinitive are 100% grammatically invariant for ALL Luxembourgish verbs
    const verbInf = resolveLemma(cleanWord) || lower;
    return pick([
      {
        exampleLu: `Mir kënnen dat zesumme ${verbInf}.`,
        exampleEn: shortEn ? `We can ${shortEn} that together.` : undefined,
      },
      {
        exampleLu: `Ech wëll elo gär ${verbInf}.`,
        exampleEn: shortEn ? `I would like to ${shortEn} now.` : undefined,
      },
      {
        exampleLu: `Wéini wëlls du ${verbInf}?`,
        exampleEn: shortEn ? `When do you want to ${shortEn}?` : undefined,
      },
      {
        exampleLu: `Mir mussen nach e bëssen ${verbInf}.`,
        exampleEn: shortEn ? `We still need to ${shortEn} a little.` : undefined,
      },
      {
        exampleLu: `Wëllt Dir muer ${verbInf}?`,
        exampleEn: shortEn ? `Would you like to ${shortEn} tomorrow?` : undefined,
      },
      {
        exampleLu: `Si wëllen am Cours ${verbInf}.`,
        exampleEn: shortEn ? `They want to ${shortEn} in class.` : undefined,
      },
      {
        exampleLu: `Kanns du mir hëllefen, dat ze ${verbInf}?`,
        exampleEn: shortEn ? `Can you help me ${shortEn} that?` : undefined,
      },
      {
        exampleLu: `Ech probéieren dat all Dag ze ${verbInf}.`,
        exampleEn: shortEn ? `I try to ${shortEn} that every day.` : undefined,
      },
    ]);
  }

  if (pos === 'adj') {
    return pick([
      {
        exampleLu: `D’Resultat ass wierklech ${lower}.`,
        exampleEn: shortEn ? `The result is really ${shortEn}.` : undefined,
      },
      {
        exampleLu: `Dat gesäit ganz ${lower} aus!`,
        exampleEn: shortEn ? `That looks very ${shortEn}!` : undefined,
      },
      {
        exampleLu: `Ech fannen dat guer net ${lower}.`,
        exampleEn: shortEn ? `I don’t find that ${shortEn} at all.` : undefined,
      },
      {
        exampleLu: `Am Ufank ass et oft ${lower}.`,
        exampleEn: shortEn ? `At the beginning it is often ${shortEn}.` : undefined,
      },
      {
        exampleLu: `Haut schéngt alles zimlech ${lower}.`,
        exampleEn: shortEn ? `Today everything seems quite ${shortEn}.` : undefined,
      },
      {
        exampleLu: `Seng Äntwert war ganz ${lower}.`,
        exampleEn: shortEn ? `Their answer was very ${shortEn}.` : undefined,
      },
    ]);
  }

  if (pos === 'number') {
    return pick([
      {
        exampleLu: `Am Grupp sinn ${lower} Leit.`,
        exampleEn: shortEn ? `There are ${shortEn} people in the group.` : undefined,
      },
      {
        exampleLu: `Ech hunn ${lower} Minutten Zäit.`,
        exampleEn: shortEn ? `I have ${shortEn} minutes of time.` : undefined,
      },
      {
        exampleLu: `D’Léisung ass op der Säit ${lower}.`,
        exampleEn: shortEn ? `The answer is on page ${shortEn}.` : undefined,
      },
      {
        exampleLu: `Et kascht just ${lower} Euro.`,
        exampleEn: shortEn ? `It costs just ${shortEn} euros.` : undefined,
      },
    ]);
  }

  if (pos === 'phrase') {
    return pick([
      {
        exampleLu: `Am Alldag héiert een oft: „${cleanWord}“`,
        exampleEn: shortEn ? `In everyday life you often hear: "${shortEn}"` : undefined,
      },
      {
        exampleLu: `Um Telefon kanns du soen: „${cleanWord}“`,
        exampleEn: shortEn ? `On the phone you can say: "${shortEn}"` : undefined,
      },
      {
        exampleLu: `Bei Frënn seet ee gär: „${cleanWord}“`,
        exampleEn: shortEn ? `With friends people like to say: "${shortEn}"` : undefined,
      },
      {
        exampleLu: `Wann een héiflech ass, seet een: „${cleanWord}“`,
        exampleEn: shortEn ? `When being polite, you say: "${shortEn}"` : undefined,
      },
    ]);
  }

  // pos === 'other' (preposition, adverb, pronoun, conjunction, exclamation, etc.)
  return pick([
    {
      exampleLu: `Héiers du „${cleanWord}“ am Dialog?`,
      exampleEn: shortEn
        ? `Do you hear "${cleanWord}" (${shortEn}) in the dialogue?`
        : undefined,
    },
    {
      exampleLu: `Liest de Saz mat „${cleanWord}“ nach eng Kéier.`,
      exampleEn: shortEn
        ? `Read the sentence with "${cleanWord}" (${shortEn}) one more time.`
        : undefined,
    },
    {
      exampleLu: `„${cleanWord}“ héiert een oft zu Lëtzebuerg.`,
      exampleEn: shortEn
        ? `"${cleanWord}" (${shortEn}) is often heard in Luxembourg.`
        : undefined,
    },
    {
      exampleLu: `Schreift e kuerze Saz mat „${cleanWord}“.`,
      exampleEn: shortEn
        ? `Write a short sentence with "${cleanWord}" (${shortEn}).`
        : undefined,
    },
  ]);
}

function analyzeWordHeuristics(raw: string): Omit<VocabSuggestion, 'source' | 'note'> {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);

  let article: string | undefined;
  let gender: VocabItem['gender'] | undefined;
  let pos: VocabItem['pos'] = 'other';
  let coreWord = trimmed;

  if (/^den\s+/i.test(trimmed)) {
    article = 'den';
    gender = 'm';
    pos = 'noun';
    coreWord = trimmed.replace(/^den\s+/i, '');
  } else if (/^de\s+/i.test(trimmed)) {
    article = 'de';
    gender = 'm';
    pos = 'noun';
    coreWord = trimmed.replace(/^de\s+/i, '');
  } else if (/^eng\s+/i.test(trimmed)) {
    article = 'eng';
    gender = 'f';
    pos = 'noun';
    coreWord = trimmed.replace(/^eng\s+/i, '');
  } else if (/^(d’|d')\s*/i.test(trimmed)) {
    article = 'd’';
    pos = 'noun';
    coreWord = trimmed.replace(/^(d’|d')\s*/i, '');
  }

  if (pos === 'other' && words.length > 1 && !trimmed.includes('/')) {
    pos = 'phrase';
  } else if (pos === 'other') {
    const first = coreWord.split('/')[0]?.trim() ?? coreWord;
    const firstLower = first.toLowerCase();
    const resolved = resolveLemma(first);
    const isCapitalized =
      first.length > 0 &&
      first[0] === first[0].toUpperCase() &&
      first[0] !== first[0].toLowerCase();

    // Language/nationality ending in -esch (e.g. Lëtzebuergesch, Däitsch, Franséisch) -> adj in LOD.lu
    if (/esch$/i.test(first)) {
      pos = 'adj';
    } else if (
      /(éiert|éieren|eiert|eieren)$/i.test(firstLower) ||
      (resolved !== firstLower && /(éieren|enen|elen|eren|en)$/i.test(resolved))
    ) {
      // Catches capitalized commands/imperatives like Kombinéiert, Lauschtert, Schreift, Liest, Markéiert!
      pos = 'verb';
    } else if (/^(een|zwee|dräi|véier|fënnef|sechs|siwen|aacht|néng|zéng)$/i.test(firstLower)) {
      pos = 'number';
    } else if (isCapitalized) {
      pos = 'noun';
      if (/(ung|heet|keet|schaf|sprooch|atioun|éit)$/i.test(first)) {
        gender = 'f';
        article = article ?? 'd’';
      } else if (/(chen|lein|ment)$/i.test(first)) {
        gender = 'n';
        article = article ?? 'd’';
      }
    } else if (/(éieren|enen|elen|eren|en)$/i.test(lower) && lower.length > 3) {
      pos = 'verb';
    } else if (/(eg|ech|esch|lech|bar|voll|los)$/i.test(lower) && lower.length > 3) {
      pos = 'adj';
    }
  }

  return {
    lu: coreWord,
    article,
    gender,
    pos,
    ipa: estimateLuxembourgishIpa(coreWord),
  };
}

function mapLodPos(rawPos: string | undefined): {
  pos?: VocabItem['pos'];
  gender?: VocabItem['gender'];
  article?: string;
} {
  if (!rawPos) return {};
  const p = rawPos.toLowerCase();
  if (p.includes('adjektiv') || p.includes('adj')) return { pos: 'adj' };
  if (p.includes('verb')) return { pos: 'verb' };
  if (p.includes('subst') || p.includes('noun') || p.includes('nom')) {
    if (p.includes('fem') || p.includes('weibl') || /\bf\b/.test(p)) {
      return { pos: 'noun', gender: 'f', article: 'd’' };
    }
    if (p.includes('neut') || p.includes('sächl') || /\bn\b/.test(p)) {
      return { pos: 'noun', gender: 'n', article: 'd’' };
    }
    if (p.includes('mask') || p.includes('masc') || p.includes('männl') || /\bm\b/.test(p)) {
      return { pos: 'noun', gender: 'm', article: 'de' };
    }
    return { pos: 'noun' };
  }
  return {};
}

function mapWiktionaryPos(rawPos: string | undefined): VocabItem['pos'] | undefined {
  if (!rawPos) return undefined;
  const p = rawPos.toLowerCase();
  if (p.includes('noun') || p.includes('proper noun')) return 'noun';
  if (p.includes('verb')) return 'verb';
  if (p.includes('adjective') || p.includes('adj')) return 'adj';
  if (p.includes('numeral') || p.includes('number')) return 'number';
  if (p.includes('phrase') || p.includes('interjection') || p.includes('proverb')) {
    return 'phrase';
  }
  if (
    p.includes('preposition') ||
    p.includes('adverb') ||
    p.includes('conjunction') ||
    p.includes('pronoun') ||
    p.includes('article') ||
    p.includes('particle')
  ) {
    return 'other';
  }
  return undefined;
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * CORS-friendly Wiktionary REST API lookup for real Luxembourgish (`lb`)
 * part-of-speech and English definitions.
 */
async function fetchWiktionaryLb(
  candidates: string[]
): Promise<{
  pos?: VocabItem['pos'];
  posLabel?: string;
  en?: string;
  exampleLu?: string;
  exampleEn?: string;
} | null> {
  const tried = new Set<string>();
  for (const raw of candidates) {
    const term = raw.trim();
    if (!term || tried.has(term)) continue;
    tried.add(term);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(
        `https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(term)}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = (await res.json()) as Record<string, unknown>;
      const lbEntries = Array.isArray(data?.lb) ? (data.lb as Array<Record<string, unknown>>) : [];
      if (lbEntries.length === 0) continue;

      const first = lbEntries[0];
      const posLabel =
        typeof first?.partOfSpeech === 'string' ? first.partOfSpeech.trim() : undefined;
      const mappedPos = mapWiktionaryPos(posLabel);

      const defs: string[] = [];
      let exampleLu: string | undefined;
      let exampleEn: string | undefined;

      for (const entry of lbEntries.slice(0, 2)) {
        const list = Array.isArray(entry?.definitions)
          ? (entry.definitions as Array<Record<string, unknown>>)
          : [];
        for (const item of list.slice(0, 2)) {
          if (typeof item?.definition === 'string') {
            const clean = stripHtmlTags(item.definition);
            if (clean && !defs.some((d) => d.toLowerCase() === clean.toLowerCase())) {
              defs.push(clean);
            }
          }
          // Extract first real Wiktionary example sentence if available
          if (!exampleLu && Array.isArray(item?.parsedExamples)) {
            const pe = item.parsedExamples[0] as Record<string, unknown> | undefined;
            if (pe && typeof pe.example === 'string') {
              const exText = stripHtmlTags(pe.example);
              if (exText.length >= 6 && exText.length <= 140) {
                exampleLu = exText;
                if (typeof pe.translation === 'string') {
                  exampleEn = stripHtmlTags(pe.translation) || undefined;
                }
              }
            }
          }
          if (!exampleLu && Array.isArray(item?.examples)) {
            const exRaw = item.examples[0];
            if (typeof exRaw === 'string') {
              const exText = stripHtmlTags(exRaw);
              if (exText.length >= 6 && exText.length <= 140) {
                exampleLu = exText;
              }
            }
          }
        }
      }

      if (mappedPos || defs.length > 0) {
        return {
          pos: mappedPos,
          posLabel,
          en: defs.length > 0 ? defs.slice(0, 2).join('; ') : undefined,
          exampleLu,
          exampleEn,
        };
      }
    } catch {
      // continue to next candidate
    }
  }
  return null;
}

/**
 * CORS-friendly live Luxembourgish -> English text translation fallback
 * (text-only via Google Translate — ZERO TTS).
 */
async function fetchLiveLbToEn(text: string): Promise<string | undefined> {
  const q = text.trim();
  if (!q) return undefined;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3800);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=lb&tl=en&dt=t&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return undefined;
    const data = (await res.json()) as unknown[];
    const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
    const translated = segments
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    if (!translated) return undefined;
    if (translated.toLowerCase() === q.toLowerCase()) return undefined;
    return translated;
  } catch {
    return undefined;
  }
}

async function fetchLodEntryById(
  entryId: string
): Promise<Record<string, unknown> | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2800);
    const res = await fetch(
      `https://lod.lu/api/en/entry/${encodeURIComponent(entryId)}`,
      { signal: ctrl.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function suggestVocabDetails(
  rawInput: string,
  variantIndex = 0
): Promise<VocabSuggestion> {
  const heuristics = analyzeWordHeuristics(rawInput);
  const lemma = resolveLemma(rawInput.split('/')[0] ?? rawInput);
  const builtin = lemma ? A1_BUILTIN_REF[lemma.toLowerCase()] : undefined;

  // Skip LOD API for known proper nouns (names/countries)
  if (isProperNounToken(rawInput) && !builtin) {
    return {
      lu: rawInput.trim(),
      pos: 'noun',
      en: rawInput.trim(),
      ipa: estimateLuxembourgishIpa(rawInput),
      source: 'smart-estimate',
      note: 'Proper noun detected (name/place) — skipped LOD.lu lookup.',
    };
  }

  // 1) Bidirectional LOD Audio <-> Auto-fill Bridge
  const cachedAudioId = getCachedLodArticleId(rawInput);
  if (lemma && !lemma.includes(' ')) {
    const candidateIds: string[] = [];
    const seenIds = new Set<string>();
    const addId = (id: string | undefined) => {
      if (!id) return;
      const upper = id.trim().toUpperCase();
      if (upper && !seenIds.has(upper)) {
        seenIds.add(upper);
        candidateIds.push(upper);
      }
    };

    addId(cachedAudioId);

    const lemmaCandidates = generateLemmaCandidates(rawInput);
    if (candidateIds.length === 0) {
      for (const cand of lemmaCandidates.slice(0, 4)) {
        const apiIds = await queryLodApiIds(cand);
        for (const id of apiIds) addId(id);
        if (apiIds.length > 0) break;
      }
    }

    for (const cand of lemmaCandidates.slice(0, 3)) {
      const slug = toLodSlug(cand);
      if (!slug) continue;
      addId(toLodArticleId(cand));
      addId(`${slug}2`);
      addId(`${slug}3`);
    }

    for (const entryId of candidateIds.slice(0, 6)) {
      const entry = await fetchLodEntryById(entryId);
      if (!entry) continue;

      setCachedLodArticleId(rawInput, entryId);

      const mapped = mapLodPos(extractLodPosRaw(entry));
      const ipaFromApi = extractLodIpa(entry);
      const enFromApi = extractLodEnglishMeanings(entry);
      const ex = extractLodExample(entry);

      const finalPos = mapped.pos ?? builtin?.pos ?? heuristics.pos;
      const finalArt = mapped.article ?? builtin?.article ?? heuristics.article;
      let finalEn = enFromApi || builtin?.en;
      if (!finalEn) {
        finalEn = await fetchLiveLbToEn(lemma || rawInput);
      }

      const generatedEx = buildStarterExample(
        builtin?.lu ?? heuristics.lu ?? rawInput,
        finalPos,
        finalArt,
        finalEn,
        variantIndex
      );
      const finalExLu =
        variantIndex > 0
          ? generatedEx.exampleLu || ex.exampleLu || builtin?.exampleLu
          : ex.exampleLu || builtin?.exampleLu || generatedEx.exampleLu;
      let finalExEn =
        variantIndex > 0
          ? generatedEx.exampleEn || ex.exampleEn || builtin?.exampleEn
          : ex.exampleEn || builtin?.exampleEn || generatedEx.exampleEn;
      if (finalExLu && !finalExEn) {
        finalExEn = await fetchLiveLbToEn(finalExLu);
      }

      const fromAudioCache = Boolean(cachedAudioId && entryId === cachedAudioId);

      return {
        ...heuristics,
        ...builtin,
        pos: finalPos,
        gender: mapped.gender ?? builtin?.gender ?? heuristics.gender,
        article: finalArt,
        ipa: ipaFromApi || builtin?.ipa || heuristics.ipa,
        en: finalEn,
        exampleLu: finalExLu,
        exampleEn: finalExEn,
        linkedAudioId: entryId,
        source: 'lod-api',
        note:
          lemma.toLowerCase() === 'lëtzebuergesch'
            ? `Filled from LOD.lu (${entryId}) — listed as adj. (“lëtzebuergesch”), also used as a noun for the language.`
            : fromAudioCache && finalEn
              ? `Linked directly to LOD.lu audio (${entryId}) — POS (${finalPos}), IPA, meaning & bilingual example.`
              : `Filled from LOD.lu (${entryId}) — POS (${finalPos}), IPA, meaning & bilingual example.`,
      };
    }
  }

  // 2) Built-in LOD-aligned A1 dictionary (instant offline accuracy)
  if (builtin) {
    const generatedEx = buildStarterExample(
      builtin.lu ?? rawInput,
      builtin.pos,
      builtin.article,
      builtin.en,
      variantIndex
    );
    return {
      ...heuristics,
      ...builtin,
      exampleLu:
        variantIndex > 0
          ? generatedEx.exampleLu || builtin.exampleLu
          : builtin.exampleLu || generatedEx.exampleLu,
      exampleEn:
        variantIndex > 0
          ? generatedEx.exampleEn || builtin.exampleEn
          : builtin.exampleEn || generatedEx.exampleEn,
      linkedAudioId: cachedAudioId,
      source: 'builtin-dict',
      note:
        lemma.toLowerCase() === 'lëtzebuergesch'
          ? 'LOD.lu lists lëtzebuergesch as adj. (also used as a noun when referring to the language).'
          : `Filled from A1 LOD-aligned dictionary — POS (${builtin.pos}), IPA, meaning & bilingual example.`,
    };
  }

  // 3) Wiktionary Luxembourgish (`lb`) REST API (CORS-friendly real partOfSpeech + EN definition + examples!)
  const wiktCandidates = [
    heuristics.lu ?? rawInput.trim(),
    lemma,
    rawInput.trim().toLowerCase(),
  ].filter((v): v is string => Boolean(v && !v.includes(' ')));

  const wikt = wiktCandidates.length > 0 ? await fetchWiktionaryLb(wiktCandidates) : null;
  const resolvedPos: VocabItem['pos'] = wikt?.pos ?? heuristics.pos ?? 'other';
  const lookupText =
    resolvedPos === 'verb' && lemma && !lemma.includes(' ')
      ? lemma
      : rawInput.trim();

  let finalEn = wikt?.en;
  if (!finalEn) {
    const liveEnRaw = await fetchLiveLbToEn(lookupText);
    finalEn =
      liveEnRaw && resolvedPos === 'verb' && !/^to\s+/i.test(liveEnRaw)
        ? `to ${liveEnRaw.toLowerCase()}`
        : liveEnRaw;
  }

  const generatedEx = buildStarterExample(
    heuristics.lu ?? rawInput,
    resolvedPos,
    resolvedPos === 'noun' ? heuristics.article : undefined,
    finalEn,
    variantIndex
  );
  const finalExampleLu =
    variantIndex > 0
      ? generatedEx.exampleLu || wikt?.exampleLu
      : wikt?.exampleLu || generatedEx.exampleLu;
  let exampleEn =
    variantIndex > 0
      ? generatedEx.exampleEn || wikt?.exampleEn
      : wikt?.exampleEn || generatedEx.exampleEn;
  if (finalExampleLu && !exampleEn) {
    exampleEn = await fetchLiveLbToEn(finalExampleLu);
  }

  if (wikt) {
    const posSummary = wikt.posLabel ? `${wikt.posLabel} → ${resolvedPos}` : resolvedPos;
    return {
      ...heuristics,
      pos: resolvedPos,
      gender: resolvedPos === 'noun' ? heuristics.gender : undefined,
      article: resolvedPos === 'noun' ? heuristics.article : undefined,
      en: finalEn,
      exampleLu: finalExampleLu,
      exampleEn,
      linkedAudioId: cachedAudioId,
      source: 'wiktionary',
      note: cachedAudioId
        ? `LOD.lu audio (${cachedAudioId}) + Wiktionary LB — POS (${posSummary}), meaning & bilingual example.`
        : `Filled via Wiktionary LB — POS (${posSummary}), IPA, meaning & bilingual example.`,
    };
  }

  // 4) Live CORS-friendly translation fallback when LOD API & Wiktionary don't have the word
  if (finalEn) {
    return {
      ...heuristics,
      pos: resolvedPos,
      en: finalEn,
      exampleLu: finalExampleLu,
      exampleEn,
      linkedAudioId: cachedAudioId,
      source: 'live-translate',
      note: cachedAudioId
        ? `LOD.lu audio (${cachedAudioId}) + live translate — POS (${resolvedPos}), meaning & bilingual example.`
        : `Filled via live translate — POS (${resolvedPos}), IPA, meaning & bilingual example.`,
    };
  }

  // 5) Offline fallback (no internet at all)
  return {
    ...heuristics,
    ...generatedEx,
    source: 'smart-estimate',
    note: 'Offline estimate — could not reach LOD.lu API, Wiktionary, or Google Translate right now.',
  };
}
