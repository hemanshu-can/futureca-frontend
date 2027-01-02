import { api } from "./client";
import type { Program } from "../types";

/** Every program that can be chosen. */
export async function fetchPrograms(): Promise<Program[]> {
  const { data } = await api.get<{ programs: Program[] }>("/programs");
  return data.programs;
}

export async function selectProgram(programId: string): Promise<Program> {
  const { data } = await api.put<{ program: Program }>("/programs/current", { programId });
  return data.program;
}

/** The signed-in student's program; null when the server has none set up. */
export async function fetchCurrentProgram(): Promise<Program | null> {
  const { data } = await api.get<{ program: Program | null }>("/programs/current");
  return data.program;
}
