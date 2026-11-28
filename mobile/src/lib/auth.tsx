import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ApiUser, LoginResponse } from "@contracts";
import { api, setToken, setUnauthorizedHandler } from "./api";
import { getItem, removeItem, setItem } from "./storage";

const TOKEN_KEY = "pathwise.token";
const USER_KEY = "pathwise.user";

type AuthState = {
  ready: boolean;
  user: ApiUser | null;
  signIn: (email: string, password: string) => Promise<ApiUser>;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<ApiUser | null>(null);

  const signOut = useCallback(async () => {
    setToken(null);
    setUser(null);
    qc.clear();
    await Promise.all([removeItem(TOKEN_KEY), removeItem(USER_KEY)]);
  }, [qc]);

  // Restore the session, then confirm it's still valid in the background.
  useEffect(() => {
    let alive = true;
    (async () => {
      const [t, u] = await Promise.all([getItem(TOKEN_KEY), getItem(USER_KEY)]);
      if (t && u && alive) {
        setToken(t);
        try {
          setUser(JSON.parse(u) as ApiUser);
        } catch {
          /* corrupted cache: sign in again */
        }
        api
          .get<{ user: ApiUser }>("/me")
          .then((r) => alive && setUser(r.user))
          .catch(() => {});
      }
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
  }, [signOut]);

  const signIn = useCallback(async (email: string, password: string) => {
    const r = await api.post<LoginResponse>("/auth/login", { email, password });
    setToken(r.token);
    await Promise.all([setItem(TOKEN_KEY, r.token), setItem(USER_KEY, JSON.stringify(r.user))]);
    setUser(r.user);
    return r.user;
  }, []);

  const value = useMemo(() => ({ ready, user, signIn, signOut }), [ready, user, signIn, signOut]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
