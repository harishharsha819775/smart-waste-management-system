import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const result = await api("/auth/me");
      setUser(result.user);
      setAuthError("");
    } catch (error) {
      setAuthError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh().catch(() => {});
  }, [refresh]);

  const signIn = useCallback(async (credentials) => {
    const result = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    setUser(result.user);
    setAuthError("");
    return result.user;
  }, []);

  const signUp = useCallback(async (details) => {
    const result = await api("/auth/register", {
      method: "POST",
      body: JSON.stringify(details),
    });
    setUser(result.user);
    setAuthError("");
    return result.user;
  }, []);

  const signOut = useCallback(async () => {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
    setAuthError("");
  }, []);

  const value = useMemo(
    () => ({ user, loading, authError, signIn, signUp, signOut, refresh }),
    [user, loading, authError, signIn, signUp, signOut, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider.");
  return value;
}
