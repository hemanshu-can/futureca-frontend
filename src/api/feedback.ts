import { api } from "./client";
import type { FeedbackItem } from "../types";

export async function fetchFeedbacks(): Promise<FeedbackItem[]> {
  const { data } = await api.get<{ feedbacks: FeedbackItem[] }>("/feedbacks");
  return data.feedbacks;
}

export async function submitFeedback(rating: number, message: string): Promise<void> {
  await api.post("/feedbacks", { rating, message });
}
