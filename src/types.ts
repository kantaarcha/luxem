export type ThemeMode = 'light' | 'sepia' | 'dark';

export type NavSection =
  | 'overview'
  | 'chapter'
  | 'vocab'
  | 'instructions'
  | 'orthografie';

export interface Chapter {
  id: string;
  code: string; // e.g., K1, WK1
  titleLu: string;
  titleTh: string;
  summaryTh: string;
  audioRange: string;
  sdlUrl: string;
  isReview?: boolean;
  topicsTh: string[];
  estimatedMinutes: number;
}

export interface VocabItem {
  id: string;
  chapterId: string;
  lu: string;
  article?: string; // e.g., 'den', 'de', 'd’'
  pos: 'noun' | 'verb' | 'adj' | 'phrase' | 'number' | 'other';
  gender?: 'm' | 'f' | 'n' | 'pl';
  pronunciationTh: string;
  th: string;
  en?: string;
  exampleLu?: string;
  exampleTh?: string;
  isCustom?: boolean;
}

export interface GrammarPoint {
  id: string;
  chapterId: string;
  titleTh: string;
  titleLu?: string;
  explanationTh: string;
  bullets?: string[];
  examples: Array<{
    lu: string;
    th: string;
    note?: string;
  }>;
}

export interface InstructionItem {
  lu: string;
  baseVerb?: string;
  pronunciationTh: string;
  th: string;
  en: string;
  exampleLu: string;
  exampleTh: string;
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

export interface StudyState {
  version: number;
  theme: ThemeMode;
  lastChapterId: string | null;
  progress: Record<string, ChapterProgress>;
  customVocab: VocabItem[];
  flashcardRatings: Record<string, { rating: FlashcardRating; updatedAt: number }>;
  quickScratchpad: string;
}
