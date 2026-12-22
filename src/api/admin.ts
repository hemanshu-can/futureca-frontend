import { api } from "./client";
import type {
  AdminNotification,
  AdminProduct,
  AdminPurchase,
  AdminUser,
  ActivityItem,
  FeedbackItem,
  OverviewStats,
} from "../types";

export async function fetchOverview(): Promise<{
  stats: OverviewStats;
  revenueBySubject: { subjectSlug: string; amount: number }[];
}> {
  const { data } = await api.get("/admin/overview");
  return data;
}

export async function fetchUsers(): Promise<AdminUser[]> {
  const { data } = await api.get<{ users: AdminUser[] }>("/admin/users");
  return data.users;
}

export async function fetchAdminPurchases(): Promise<{
  revenue: number;
  profit: number;
  purchases: AdminPurchase[];
}> {
  const { data } = await api.get("/admin/purchases");
  return data;
}

export async function fetchProducts(): Promise<AdminProduct[]> {
  const { data } = await api.get<{ products: AdminProduct[] }>("/admin/products");
  return data.products;
}

export async function createProduct(payload: Partial<AdminProduct> & { slug: string; name: string; short: string; price: number }): Promise<void> {
  await api.post("/admin/products", payload);
}

export async function updateProduct(slug: string, payload: Partial<AdminProduct>): Promise<void> {
  await api.patch(`/admin/products/${slug}`, payload);
}

export async function fetchAdminNotifications(): Promise<AdminNotification[]> {
  const { data } = await api.get<{ notifications: AdminNotification[] }>("/admin/notifications");
  return data.notifications;
}

export async function createNotification(title: string, body: string, type: string): Promise<void> {
  await api.post("/admin/notifications", { title, body, type });
}

export async function updateNotificationStatus(id: string, status: string): Promise<void> {
  await api.patch(`/admin/notifications/${id}`, { status });
}

export async function fetchAdminFeedbacks(): Promise<FeedbackItem[]> {
  const { data } = await api.get<{ feedbacks: FeedbackItem[] }>("/admin/feedbacks");
  return data.feedbacks;
}

export async function fetchActivity(): Promise<ActivityItem[]> {
  const { data } = await api.get<{ activity: ActivityItem[] }>("/admin/activity");
  return data.activity;
}
