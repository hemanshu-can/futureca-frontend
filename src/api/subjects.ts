import { api } from "./client";
import type { SubjectMeta, SubjectDetail } from "../types";

export async function fetchSubjects(): Promise<SubjectMeta[]> {
  const { data } = await api.get<{ subjects: SubjectMeta[] }>("/subjects");
  return data.subjects;
}

export async function fetchSubject(id: string): Promise<SubjectDetail> {
  const { data } = await api.get<{ subject: SubjectDetail }>(`/subjects/${id}`);
  return data.subject;
}
