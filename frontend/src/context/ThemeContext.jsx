import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {

  // Always start in LIGHT mode
  const [dark, setDark] = useState(false)

  useEffect(() => {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('imp_theme', 'light')
  }, [])

  const toggle = useCallback(() => {
    setDark((prev) => {
      const next = !prev
      document.documentElement.classList.toggle('dark', next)
      localStorage.setItem('imp_theme', next ? 'dark' : 'light')
      return next
    })
  }, [])

  const value = useMemo(
    () => ({
      dark,
      toggle,
    }),
    [dark, toggle]
  )

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)