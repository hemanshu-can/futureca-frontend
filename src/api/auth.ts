import { api } from "./client";
import type { AuthResponse, User } from "../types";

export async function demoSignIn(): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/demo");
  return data;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/login", { email, password });
  return data;
}

export async function fetchMe(): Promise<User> {
  const { data } = await api.get<{ user: User }>("/auth/me");
  return data.user;
}
