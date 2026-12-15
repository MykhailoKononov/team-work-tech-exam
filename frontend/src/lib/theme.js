import { useCallback, useState } from 'react'

const KEY = 'campus.theme'

// index.html sets data-theme before React loads (no flash); this hook keeps it in sync.
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Storage can be blocked (private mode); the theme still switches for this visit.
    }
    setTheme(next)
  }, [theme])

  return { theme, toggle }
}
