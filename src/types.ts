export type ThemeMode = 'light' | 'sepia' | 'dark';

export type NavSection =
  | 'overview'
  | 'chapter'
  | 'vocab'
  | 'translator'
  | 'instructions'
  | 'orthografie'
  | 'links';

export interface Chapter {
  id: string;
  code: string; // e.g., K1, WK1
  titleLu: string;
  titleEn: string;
  summaryEn: string;
  audioRange: string;
  sdlUrl: string;
  isReview?: boolean;
  topicsEn: string[];
  estimatedMinutes: number;
}

export interface VocabItem {
  id: string;
  chapterId: string;
  lu: string;
  article?: string; // e.g., 'den', 'de', 'd’'
  pos: 'noun' | 'verb' | 'adj' | 'phrase' | 'number' | 'other';
  gender?: 'm' | 'f' | 'n' | 'pl';
  ipa?: string;
  en: string;
  exampleLu?: string;
  exampleEn?: string;
  isCustom?: boolean;
}

export interface GrammarPoint {
  id: string;
  chapterId: string;
  titleEn: string;
  titleLu?: string;
  explanationEn: string;
  bullets?: string[];
  examples: Array<{
    lu: string;
    en: string;
    note?: string;
  }>;
}

export interface InstructionItem {
  lu: string;
  baseVerb?: string;
  ipa?: string;
  en: string;
  exampleLu: string;
  exampleEn: string;
  category: 'listen-speak' | 'read-write' | 'exercise' | 'classroom';
}

export type FlashcardRating = 'again' | 'good' | 'easy';

export interface ChapterProgress {
  completed: boolean;
  lastPage: number;
  note: string;
  audioTime?: number;
  updatedAt: number;
}

export interface TranslationHistoryItem {
  id: string;
  direction: 'lb-en' | 'en-lb';
  query: string;
  result: string;
  createdAt: number;
}

export interface StudyState {
  version: number;
  theme: ThemeMode;
  lastChapterId: string | null;
  progress: Record<string, ChapterProgress>;
  customVocab: VocabItem[];
  flashcardRatings: Record<string, { rating: FlashcardRating; updatedAt: number }>;
  quickScratchpad: string;
  translateHistory?: TranslationHistoryItem[];
}
