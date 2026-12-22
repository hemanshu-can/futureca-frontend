import { api } from "./client";
import type { NotificationItem } from "../types";

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const { data } = await api.get<{ notifications: NotificationItem[] }>("/notifications");
  return data.notifications;
}
