import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchCurrentProgram, fetchPrograms, selectProgram } from "../api/programs";
import { FALLBACK_EXAM, type NextExam } from "../lib/exam";
import type { Program } from "../types";

interface ProgramContextValue {
  /** The selected program; null until loaded or when the server has none. */
  program: Program | null;
  /** Every program the student can switch to. */
  programs: Program[];
  /** Switch the program. Rejects when it could not be saved. */
  select: (id: string) => Promise<void>;
}

const ProgramContext = createContext<ProgramContextValue | undefined>(undefined);

/** Loads the student's program: exam dates and everything else that is the same for all its students. */
export function ProgramProvider({ children }: { children: ReactNode }) {
  const [program, setProgram] = useState<Program | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [switches, setSwitches] = useState(0);

  useEffect(() => {
    fetchCurrentProgram()
      .then(setProgram)
      .catch(() => undefined);
    fetchPrograms()
      .then(setPrograms)
      .catch(() => undefined);
  }, []);

  const select = useCallback(async (id: string) => {
    setProgram(await selectProgram(id));
    setSwitches((n) => n + 1);
  }, []);

  const value = useMemo(() => ({ program, programs, select }), [program, programs, select]);
  return (
    <ProgramContext.Provider value={value}>
      {/* Subjects, progress and the planner all depend on the program: after a switch they start afresh. */}
      <Fragment key={switches}>{children}</Fragment>
    </ProgramContext.Provider>
  );
}

export function usePrograms(): ProgramContextValue {
  const ctx = useContext(ProgramContext);
  if (!ctx) throw new Error("usePrograms must be used within a ProgramProvider");
  return ctx;
}

/** The next exam of the student's program. */
export function useNextExam(): NextExam {
  const attempt = usePrograms().program?.nextAttempt;
  return attempt ? { label: attempt.label, date: attempt.startDate } : FALLBACK_EXAM;
}
