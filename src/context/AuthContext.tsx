import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { API_BASE_URL } from "../api/client";
import * as authApi from "../api/auth";
import { setSessionHint } from "../lib/sessionHint";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signInDemo: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInGoogle: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, ask the API who we are. The session JWT lives in an HttpOnly
  // cookie the browser attaches automatically (withCredentials) — JavaScript
  // never sees the token.
  useEffect(() => {
    let cancelled = false;
    authApi
      .fetchMe()
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {
        /* 401 simply means "not signed in" */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loading) setSessionHint(!!user);
  }, [user, loading]);

  // Global listener: when the API client detects a 401, drop the session.
  useEffect(() => {
    const handler = () => setUser(null);
    window.addEventListener("futureca:unauthorized", handler);
    return () => window.removeEventListener("futureca:unauthorized", handler);
  }, []);

  const signInDemo = useCallback(async () => {
    setUser(await authApi.demoSignIn());
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setUser(await authApi.login(email, password));
  }, []);

  // Full-page navigation to the backend OAuth start route; the browser follows
  // the Google consent flow and returns with the session cookie set.
  const signInGoogle = useCallback(() => {
    window.location.assign(`${API_BASE_URL}/auth/google`);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* clear local state regardless */
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signInDemo, signIn, signInGoogle, signOut }),
    [user, loading, signInDemo, signIn, signInGoogle, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
