"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api, { getToken, setToken, clearToken } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know if the user is logged in
  const router = useRouter();

  // On first load: if a token exists, ask the backend who the user is
  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api.get("/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password, remember = true) => {
    const res = await api.post("/auth/login", { email, password });
    setToken(res.data.token, remember);
    setUser(res.data.user);
    router.push("/dashboard");
  };

  const register = async (form) => {
    const res = await api.post("/auth/register", form);
    setToken(res.data.token, true);
    setUser(res.data.user);
    router.push("/dashboard");
  };

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    router.push("/login");
  }, [router]);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
