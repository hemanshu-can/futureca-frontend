import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as progressApi from "../api/progress";
import type { ProgressChange } from "../api/progress";
import type { ProgressSummary, SubjectProgressUpdate } from "../types";

interface ProgressContextValue {
  /** Null until the first successful fetch. */
  summary: ProgressSummary | null;
  loaded: boolean;
  refresh: () => Promise<void>;
  /** Save ticks. Rejects when the save failed so the caller can revert. */
  applyUpdate: (subjectSlug: string, change: ProgressChange) => Promise<void>;
  reset: () => Promise<void>;
}

const ProgressContext = createContext<ProgressContextValue | undefined>(undefined);

/** Replace one subject's numbers and recompute the overall totals. */
function mergeUpdate(summary: ProgressSummary, update: SubjectProgressUpdate): ProgressSummary {
  const { done, total, pct } = update;
  const subjects = summary.subjects.map((s) =>
    s.subjectId === update.subjectId ? { ...s, done, total, pct, topics: total } : s
  );
  const allDone = subjects.reduce((n, s) => n + s.done, 0);
  const allTotal = subjects.reduce((n, s) => n + s.total, 0);
  return {
    subjects,
    overall: {
      done: allDone,
      total: allTotal,
      pct: allTotal ? Math.round((allDone / allTotal) * 100) : 0,
    },
  };
}

/** Server-backed study progress for the signed-in user. */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [summary, setSummary] = useState<ProgressSummary | null>(null);

  // Requests run one at a time, in order: quick tick/untick clicks cannot
  // overtake each other and a slow refresh cannot overwrite a newer update.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const result = queue.current.then(task);
    queue.current = result.catch(() => undefined);
    return result;
  }, []);

  const refresh = useCallback(
    () => enqueue(async () => setSummary(await progressApi.fetchProgressSummary())),
    [enqueue]
  );

  const applyUpdate = useCallback(
    async (subjectSlug: string, change: ProgressChange) => {
      try {
        await enqueue(async () => {
          const update = await progressApi.updateProgress(subjectSlug, change);
          setSummary((prev) => prev && mergeUpdate(prev, update));
        });
      } catch (err) {
        refresh().catch(() => undefined);
        throw err;
      }
    },
    [enqueue, refresh]
  );

  const reset = useCallback(async () => {
    await enqueue(progressApi.resetProgress);
    await refresh();
  }, [enqueue, refresh]);

  useEffect(() => {
    const onFocus = () => {
      refresh().catch(() => undefined);
    };
    onFocus();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  const value = useMemo(
    () => ({ summary, loaded: summary !== null, refresh, applyUpdate, reset }),
    [summary, refresh, applyUpdate, reset]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used within a ProgressProvider");
  return ctx;
}
