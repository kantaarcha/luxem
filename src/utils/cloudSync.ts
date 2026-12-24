import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  StudyState,
  TranslationHistoryItem,
  VocabItem,
} from '../types';

export interface CloudUserState {
  uid: string;
  theme: StudyState['theme'];
  lastChapterId?: string;
  quickScratchpad: string;
  progress: StudyState['progress'];
  flashcardRatings: StudyState['flashcardRatings'];
  updatedAt: number;
}

function clampStr(val: string | undefined, max: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, max);
}

/**
 * Normalizes `127.0.0.1` to `localhost` before Google Sign-In popup
 * (Firebase Auth pre-authorizes `localhost`, never raw numeric IPv4).
 */
export function ensureLocalhostForAuth(): boolean {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return false;
  }
  return true;
}

export async function signInWithGoogle(): Promise<User | null> {
  if (!ensureLocalhostForAuth()) return null;
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export function serializeUserState(uid: string, state: StudyState): CloudUserState {
  const payload: CloudUserState = {
    uid,
    theme: state.theme,
    quickScratchpad: (state.quickScratchpad || '').slice(0, 50000),
    progress: state.progress ?? {},
    flashcardRatings: state.flashcardRatings ?? {},
    updatedAt: Date.now(),
  };
  if (state.lastChapterId) {
    payload.lastChapterId = state.lastChapterId.slice(0, 100);
  }
  return payload;
}

export function serializeCustomVocab(
  uid: string,
  item: VocabItem
): Record<string, unknown> {
  const data: Record<string, unknown> = {
    ownerId: uid,
    id: item.id.slice(0, 120),
    chapterId: item.chapterId.slice(0, 100),
    lu: item.lu.trim().slice(0, 200),
    pos: item.pos,
    en: item.en.trim().slice(0, 400),
    isCustom: true,
    updatedAt: Date.now(),
  };
  const article = clampStr(item.article, 30);
  if (article) data.article = article;
  if (item.gender) data.gender = item.gender;
  const ipa = clampStr(item.ipa, 150);
  if (ipa) data.ipa = ipa;
  const exampleLu = clampStr(item.exampleLu, 500);
  if (exampleLu) data.exampleLu = exampleLu;
  const exampleEn = clampStr(item.exampleEn, 500);
  if (exampleEn) data.exampleEn = exampleEn;
  return data;
}

export function serializeHistoryEntry(
  uid: string,
  item: TranslationHistoryItem
): Record<string, unknown> {
  return {
    ownerId: uid,
    id: item.id.slice(0, 120),
    direction: item.direction,
    query: item.query.trim().slice(0, 500),
    result: item.result.trim().slice(0, 1000),
    createdAt: item.createdAt,
  };
}

export async function pushUserStudyState(
  uid: string,
  state: StudyState
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), serializeUserState(uid, state));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function upsertCloudVocab(
  uid: string,
  item: VocabItem
): Promise<void> {
  const path = `users/${uid}/customVocab/${item.id}`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'customVocab', item.id),
      serializeCustomVocab(uid, item)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudVocab(
  uid: string,
  vocabId: string
): Promise<void> {
  const path = `users/${uid}/customVocab/${vocabId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customVocab', vocabId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertCloudHistory(
  uid: string,
  item: TranslationHistoryItem
): Promise<void> {
  const path = `users/${uid}/translateHistory/${item.id}`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'translateHistory', item.id),
      serializeHistoryEntry(uid, item)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudHistory(
  uid: string,
  entryId: string
): Promise<void> {
  const path = `users/${uid}/translateHistory/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'translateHistory', entryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearAllCloudHistory(uid: string): Promise<void> {
  const colPath = `users/${uid}/translateHistory`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'translateHistory'));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, colPath);
  }
}

/**
 * On first sign-in on a device, merges existing local custom words, ratings, progress,
 * and history into Firestore without wiping cloud data.
 */
export async function mergeLocalStateIntoCloud(
  uid: string,
  local: StudyState
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  let cloudExists = false;
  let cloudState: Partial<CloudUserState> = {};

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      cloudExists = true;
      cloudState = snap.data() as Partial<CloudUserState>;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  // Merge progress (keep newer updatedAt per chapter)
  const mergedProgress = { ...(cloudState.progress ?? {}) };
  for (const [chId, localProg] of Object.entries(local.progress ?? {})) {
    const cloudProg = mergedProgress[chId];
    if (!cloudProg || (localProg.updatedAt ?? 0) > (cloudProg.updatedAt ?? 0)) {
      mergedProgress[chId] = localProg;
    }
  }

  // Merge flashcard ratings (keep newer updatedAt per vocabId)
  const mergedRatings = { ...(cloudState.flashcardRatings ?? {}) };
  for (const [vId, localRating] of Object.entries(local.flashcardRatings ?? {})) {
    const cloudRating = mergedRatings[vId];
    if (!cloudRating || (localRating.updatedAt ?? 0) > (cloudRating.updatedAt ?? 0)) {
      mergedRatings[vId] = localRating;
    }
  }

  const mergedState: StudyState = {
    ...local,
    theme: cloudExists && cloudState.theme ? cloudState.theme : local.theme,
    lastChapterId:
      cloudExists && cloudState.lastChapterId
        ? cloudState.lastChapterId
        : local.lastChapterId,
    quickScratchpad:
      cloudExists && cloudState.quickScratchpad
        ? cloudState.quickScratchpad
        : local.quickScratchpad,
    progress: mergedProgress,
    flashcardRatings: mergedRatings,
  };

  await pushUserStudyState(uid, mergedState);

  // Upload any local custom words not yet present in cloud
  if (local.customVocab.length > 0) {
    try {
      const snap = await getDocs(collection(db, 'users', uid, 'customVocab'));
      const existingIds = new Set(snap.docs.map((d) => d.id));
      for (const item of local.customVocab) {
        if (!existingIds.has(item.id) && item.lu.trim() && item.en.trim()) {
          await upsertCloudVocab(uid, item);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/customVocab`);
    }
  }

  // Upload any local translation history not yet present in cloud (max 80)
  const localHistory = (local.translateHistory ?? []).slice(0, 80);
  if (localHistory.length > 0) {
    try {
      const snap = await getDocs(collection(db, 'users', uid, 'translateHistory'));
      const existingIds = new Set(snap.docs.map((d) => d.id));
      for (const item of localHistory) {
        if (!existingIds.has(item.id) && item.query.trim()) {
          await upsertCloudHistory(uid, item);
        }
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `users/${uid}/translateHistory`
      );
    }
  }
}

export function subscribeToCloudSync(
  uid: string,
  callbacks: {
    onUserState: (state: CloudUserState) => void;
    onCustomVocab: (items: VocabItem[]) => void;
    onHistory: (items: TranslationHistoryItem[]) => void;
    onError: (err: unknown) => void;
  }
): () => void {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          callbacks.onUserState(snap.data() as CloudUserState);
        }
      },
      (err) => {
        callbacks.onError(err);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'users', uid, 'customVocab'),
      (snap) => {
        const items: VocabItem[] = snap.docs.map((d) => {
          const data = d.data() as VocabItem;
          return { ...data, isCustom: true };
        });
        callbacks.onCustomVocab(items);
      },
      (err) => {
        callbacks.onError(err);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'users', uid, 'translateHistory'),
      (snap) => {
        const items: TranslationHistoryItem[] = snap.docs
          .map((d) => d.data() as TranslationHistoryItem)
          .sort((a, b) => b.createdAt - a.createdAt);
        callbacks.onHistory(items);
      },
      (err) => {
        callbacks.onError(err);
      }
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}
