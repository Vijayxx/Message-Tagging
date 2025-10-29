import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

interface AuthState {
  token: string;
  phone: string;
  expiresAt: number;
}

interface AuthContextValue {
  state: AuthState | null;
  login: (payload: { token: string; phone: string; expiresIn: number }) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, setState] = useState<AuthState | null>(null);

  useEffect(() => {
    if (!state) {
      return;
    }
    const timeout = state.expiresAt - Date.now();
    if (timeout <= 0) {
      setState(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setState(null);
    }, timeout);
    return () => window.clearTimeout(timer);
  }, [state]);

  const login = useCallback(({ token, phone, expiresIn }: { token: string; phone: string; expiresIn: number }) => {
    setState({ token, phone, expiresAt: Date.now() + expiresIn * 1000 });
  }, []);

  const logout = useCallback(() => {
    setState(null);
  }, []);

  const value = useMemo(() => ({ state, login, logout }), [state, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
