/**
 * Client-side mastery tracking (mirrors the reference app's localStorage
 * behaviour). Keys are `subjectId::moduleIdx::chapterIdx::subIdx`. The full
 * topic count for each subject is registered when its syllabus is opened, so
 * the dashboard can show accurate progress without loading every syllabus.
 */

const KEY = "futureca-progress-v1";

export interface SubjectProgress {
  done: number;
  total: number;
  pct: number;
}

interface Store {
  mastered: string[];
  totals: Record<string, number>;
}

function readStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Store>;
      if (parsed && Array.isArray(parsed.mastered)) {
        return { mastered: parsed.mastered, totals: parsed.totals ?? {} };
      }
    }
  } catch {
    /* ignore */
  }
  return { mastered: [], totals: {} };
}

function writeStore(store: Store): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const CHANGE_EVENT = "futureca-progress-change";

/** Subscribe to progress changes (same-tab writes and cross-tab storage events). */
export function subscribeProgress(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === KEY) listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function topicKey(
  subjectId: string,
  moduleIdx: number,
  chapterIdx: number,
  subIdx: number
): string {
  return `${subjectId}::${moduleIdx}::${chapterIdx}::${subIdx}`;
}

export function isDone(key: string): boolean {
  return readStore().mastered.includes(key);
}

export function setDone(key: string, done: boolean): void {
  const store = readStore();
  const has = store.mastered.includes(key);
  if (done && !has) store.mastered.push(key);
  if (!done && has) store.mastered = store.mastered.filter((k) => k !== key);
  writeStore(store);
}

/** Persist the authoritative total topic count for a subject. */
export function registerTotal(subjectId: string, total: number): void {
  const store = readStore();
  store.totals[subjectId] = total;
  writeStore(store);
}

function countDone(subjectId: string): number {
  const prefix = `${subjectId}::`;
  return readStore().mastered.filter((k) => k.startsWith(prefix)).length;
}

export function subjectProgress(subjectId: string, total?: number): SubjectProgress {
  const done = countDone(subjectId);
  const t = total ?? readStore().totals[subjectId] ?? 0;
  const pct = t ? Math.round((done / t) * 100) : 0;
  return { done, total: t, pct };
}

export function overallProgress(
  entries: { subjectId: string; total: number }[]
): SubjectProgress {
  let done = 0;
  let total = 0;
  for (const e of entries) {
    const p = subjectProgress(e.subjectId, e.total);
    done += p.done;
    total += p.total;
  }
  const pct = total ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}

export function resetProgress(): void {
  writeStore({ mastered: [], totals: {} });
}
