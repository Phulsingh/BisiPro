import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"

export type Theme = "light" | "dark"

type ThemeContextValue = {
  theme: Theme
  toggleTheme: () => void
}

/** Also read by the small script in index.html, so keep both names the same. */
const THEME_KEY = "bisipro-theme"

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

export function ThemeProvider({ children }: { children: ReactNode }) {
  // index.html has already set the class from the saved choice before React loads.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains("dark") ? "dark" : "light"
  )

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
  }, [theme])

  const toggleTheme = useCallback(() => {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark"

    setTheme(nextTheme)

    try {
      localStorage.setItem(THEME_KEY, nextTheme)
    } catch {
      // Storage can be blocked by the browser; the switch still works until the page reloads.
    }
  }, [theme])

  const value = useMemo<ThemeContextValue>(() => ({ theme, toggleTheme }), [theme, toggleTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error("useTheme must be used within a ThemeProvider.")
  return context
}
