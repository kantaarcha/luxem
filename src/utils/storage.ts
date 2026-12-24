import type { ChapterProgress, StudyState } from '../types';

const STORAGE_KEY = 'luxem_a1_study_state_v1';

export const DEFAULT_STATE: StudyState = {
  version: 1,
  theme: 'light',
  lastChapterId: 'kapitel-1',
  progress: {},
  customVocab: [],
  flashcardRatings: {},
  quickScratchpad: '',
  translateHistory: [],
};

export function loadStudyState(): StudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    // Migrate older custom vocab entries that stored meaning in `th`
    const customVocab = Array.isArray(parsed.customVocab)
      ? parsed.customVocab.map((item) => {
          const legacy = item as unknown as Record<string, unknown>;
          return {
            ...item,
            en: item.en || (typeof legacy.th === 'string' ? legacy.th : ''),
            exampleEn:
              item.exampleEn ||
              (typeof legacy.exampleTh === 'string' ? legacy.exampleTh : undefined),
          };
        })
      : [];
    return {
      ...DEFAULT_STATE,
      ...parsed,
      progress: parsed.progress ?? {},
      customVocab,
      flashcardRatings: parsed.flashcardRatings ?? {},
      quickScratchpad: parsed.quickScratchpad ?? '',
      translateHistory: Array.isArray(parsed.translateHistory)
        ? parsed.translateHistory
        : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveStudyState(state: StudyState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function getChapterProgress(
  state: StudyState,
  chapterId: string
): ChapterProgress {
  return (
    state.progress[chapterId] ?? {
      completed: false,
      lastPage: 1,
      note: '',
      updatedAt: 0,
    }
  );
}

export function exportStudyBackup(state: StudyState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `luxem-a1-backup-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importStudyBackup(file: File): Promise<StudyState> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<StudyState>;
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Invalid backup file format.');
  }
  return {
    ...DEFAULT_STATE,
    ...parsed,
    version: 1,
    progress: parsed.progress ?? {},
    customVocab: Array.isArray(parsed.customVocab) ? parsed.customVocab : [],
    flashcardRatings: parsed.flashcardRatings ?? {},
    quickScratchpad: parsed.quickScratchpad ?? '',
  };
}
