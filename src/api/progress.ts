import { api } from "./client";
import type { ProgressSummary, SubjectProgressUpdate } from "../types";

export interface ProgressChange {
  add?: string[];
  remove?: string[];
}

export async function fetchProgressSummary(): Promise<ProgressSummary> {
  const { data } = await api.get<ProgressSummary>("/progress");
  return data;
}

export async function updateProgress(
  subjectSlug: string,
  change: ProgressChange
): Promise<SubjectProgressUpdate> {
  const { data } = await api.put<SubjectProgressUpdate>(`/progress/${subjectSlug}`, change);
  return data;
}

export async function resetProgress(): Promise<void> {
  await api.delete("/progress");
}
