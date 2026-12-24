import { api } from "./client";
import type { User } from "../types";

export async function demoSignIn(): Promise<User> {
  const { data } = await api.post<{ user: User }>("/auth/demo");
  return data.user;
}

export async function login(email: string, password: string): Promise<User> {
  const { data } = await api.post<{ user: User }>("/auth/login", { email, password });
  return data.user;
}

export async function fetchMe(): Promise<User> {
  const { data } = await api.get<{ user: User }>("/auth/me");
  return data.user;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}
