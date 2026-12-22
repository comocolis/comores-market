'use client'

import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)
const THEME_CHANGE = 'comores-theme-change'

function getTheme(): Theme {
  const stored = window.localStorage.getItem('theme')
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function subscribeToTheme(listener: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  window.addEventListener('storage', listener)
  window.addEventListener(THEME_CHANGE, listener)
  media.addEventListener('change', listener)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener(THEME_CHANGE, listener)
    media.removeEventListener('change', listener)
  }
}

function setTheme(theme: Theme) {
  window.localStorage.setItem('theme', theme)
  window.dispatchEvent(new Event(THEME_CHANGE))
}

function toggleTheme() {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark')
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, () => 'light' as const)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', getTheme() === 'dark')
  }, [theme])
  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme requires ThemeProvider')
  return context
}
