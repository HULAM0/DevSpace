"use client";
import { createContext, useContext, useEffect } from "react";

const ThemeContext = createContext({ theme: "dark", setTheme: () => {} });

// DevSpace uses the Dark Emerald theme exclusively.
export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "dark");
    try {
      localStorage.removeItem("devspace_theme");
    } catch {}
  }, []);

  return <ThemeContext.Provider value={{ theme: "dark", setTheme: () => {} }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
