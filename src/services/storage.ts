import { createInitialAppState } from '../data/seed';
import type { AppState, AttemptRecord, DailySession, MockExam, Question, StudyTopic } from '../types';

const DB_NAME = 'aprova10_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state_store';
const STATE_KEY = 'primary_state';
const LS_FALLBACK_KEY = 'aprova10_state_v1';

function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIndexedDB(): Promise<AppState | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STATE_KEY);
      getReq.onsuccess = () => {
        db.close();
        resolve((getReq.result as AppState | undefined) ?? null);
      };
      getReq.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeToIndexedDB(state: AppState): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(state, STATE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

function readFromLocalStorage(): AppState | null {
  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppState;
  } catch {
    return null;
  }
}

function writeToLocalStorage(state: AppState): void {
  try {
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    // Em caso de cota cheia no localStorage, o IndexedDB mantém o estado integral.
  }
}

function hydrateState(loaded: Partial<AppState> | null): AppState {
  const seed = createInitialAppState();
  if (!loaded || typeof loaded !== 'object') return seed;

  return {
    topics: Array.isArray(loaded.topics) && loaded.topics.length > 0 ? loaded.topics : seed.topics,
    questions:
      Array.isArray(loaded.questions) && loaded.questions.length > 0
        ? loaded.questions
        : seed.questions,
    attempts: Array.isArray(loaded.attempts) ? loaded.attempts : [],
    dailySessions:
      loaded.dailySessions && typeof loaded.dailySessions === 'object' ? loaded.dailySessions : {},
    mockExams: Array.isArray(loaded.mockExams) ? loaded.mockExams : [],
    settings: {
      theme:
        loaded.settings?.theme === 'light' || loaded.settings?.theme === 'colorful'
          ? loaded.settings.theme
          : 'dark',
      defaultFormat:
        loaded.settings?.defaultFormat === 'certo_errado' ||
        loaded.settings?.defaultFormat === 'misto'
          ? loaded.settings.defaultFormat
          : 'multipla_escolha',
      defaultSimuladoSize:
        typeof loaded.settings?.defaultSimuladoSize === 'number'
          ? loaded.settings.defaultSimuladoSize
          : 15,
      schemaVersion: 1,
    },
  };
}

export async function loadAppState(): Promise<AppState> {
  const idbData = await readFromIndexedDB();
  if (idbData) {
    const hydrated = hydrateState(idbData);
    writeToLocalStorage(hydrated);
    return hydrated;
  }

  const lsData = readFromLocalStorage();
  if (lsData) {
    const hydrated = hydrateState(lsData);
    await writeToIndexedDB(hydrated);
    return hydrated;
  }

  const initial = createInitialAppState();
  await saveAppState(initial);
  return initial;
}

export async function saveAppState(state: AppState): Promise<void> {
  writeToLocalStorage(state);
  await writeToIndexedDB(state);
}

export function mergeAppStates(current: AppState, incoming: AppState): AppState {
  const topicMap = new Map<string, StudyTopic>();
  for (const t of current.topics) topicMap.set(t.name.trim().toLowerCase(), t);
  for (const t of incoming.topics) {
    const key = t.name.trim().toLowerCase();
    if (!topicMap.has(key)) topicMap.set(key, t);
  }

  const questionMap = new Map<string, Question>();
  for (const q of current.questions) questionMap.set(q.id, q);
  for (const q of incoming.questions) questionMap.set(q.id, q);

  const attemptMap = new Map<string, AttemptRecord>();
  for (const a of current.attempts) attemptMap.set(a.id, a);
  for (const a of incoming.attempts) attemptMap.set(a.id, a);

  const mockMap = new Map<string, MockExam>();
  for (const m of current.mockExams) mockMap.set(m.id, m);
  for (const m of incoming.mockExams) mockMap.set(m.id, m);

  const dailySessions: Record<string, DailySession> = {
    ...current.dailySessions,
    ...incoming.dailySessions,
  };

  return {
    topics: Array.from(topicMap.values()),
    questions: Array.from(questionMap.values()),
    attempts: Array.from(attemptMap.values()),
    dailySessions,
    mockExams: Array.from(mockMap.values()),
    settings: current.settings,
  };
}
