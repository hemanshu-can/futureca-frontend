import { api } from "./client";
import type { PlannerAnswer, PlannerPreferences, PlannerState, PlannerStep } from "../types";

/** The planner may need several model calls for one answer. */
const CHAT_TIMEOUT_MS = 90_000;

export async function fetchPlanner(): Promise<PlannerState> {
  const { data } = await api.get<PlannerState>("/planner");
  return data;
}

export async function sendPlannerMessage(message: string): Promise<PlannerAnswer> {
  const { data } = await api.post<PlannerAnswer>("/planner/chat", { message }, { timeout: CHAT_TIMEOUT_MS });
  return data;
}

/** Start the questions that come before a first plan. */
export async function startPlannerQuestions(): Promise<PlannerStep> {
  const { data } = await api.post<PlannerStep>("/planner/questions");
  return data;
}

export async function answerPlannerQuestion(answer: Partial<PlannerPreferences>): Promise<PlannerStep> {
  const { data } = await api.post<PlannerStep>("/planner/answers", answer);
  return data;
}

/** Spend today on one subject; "" follows the plan. */
export async function setPlannerFocus(subjectId: string): Promise<PlannerStep> {
  const { data } = await api.put<PlannerStep>("/planner/focus", { subjectId });
  return data;
}

export async function savePlannerPreferences(preferences: PlannerPreferences): Promise<PlannerAnswer> {
  const { data } = await api.put<PlannerAnswer>("/planner/preferences", preferences);
  return data;
}
