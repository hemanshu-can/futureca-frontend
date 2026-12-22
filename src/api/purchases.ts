import { api } from "./client";
import type { Purchase } from "../types";

export async function fetchPurchases(): Promise<Purchase[]> {
  const { data } = await api.get<{ purchases: Purchase[] }>("/purchases");
  return data.purchases;
}

export async function purchaseSubject(subjectId: string): Promise<Purchase> {
  const { data } = await api.post<{ purchase: Purchase }>("/purchases", { subjectId });
  return data.purchase;
}
