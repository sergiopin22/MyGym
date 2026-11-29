import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { applyTheme, getStoredThemeId } from '../themes/applyTheme'
import { THEMES, type ThemeId } from '../themes/presets'
import {
  applyFocusAccent,
  applyUiLayout,
} from '../ui/applyUiLayout'
import {
  FOCUS_ACCENTS,
  FOCUS_ACCENT_STORAGE_KEY,
  getStoredFocusAccent,
  getStoredUiLayout,
  type FocusAccentId,
  type UiLayoutId,
} from '../ui/layoutMode'
import { scheduleCloudSync } from '../sync/autoSync'

interface ThemeContextValue {
  themeId: ThemeId
  setThemeId: (id: ThemeId) => void
  uiLayout: UiLayoutId
  setUiLayout: (id: UiLayoutId) => void
  focusAccent: FocusAccentId
  setFocusAccent: (id: FocusAccentId) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>(() => getStoredThemeId())
  const [uiLayout, setUiLayoutState] = useState<UiLayoutId>(() =>
    getStoredUiLayout(),
  )
  const [focusAccent, setFocusAccentState] = useState<FocusAccentId>(() =>
    getStoredFocusAccent(),
  )

  const value = useMemo(
    () => ({
      themeId,
      setThemeId: (id: ThemeId) => {
        applyTheme(id)
        // Reaplica layout actual (Focus o Cinematic) encima del tema legacy.
        applyUiLayout(uiLayout, focusAccent)
        setThemeIdState(id)
        scheduleCloudSync({ delayMs: 2500 })
      },
      uiLayout,
      setUiLayout: (id: UiLayoutId) => {
        applyUiLayout(id, focusAccent)
        setUiLayoutState(id === 'classic' ? 'focus' : id)
        scheduleCloudSync({ delayMs: 2500 })
      },
      focusAccent,
      setFocusAccent: (id: FocusAccentId) => {
        setFocusAccentState(id)
        if (uiLayout === 'cinematic') {
          // Guarda el acento para cuando vuelvas a Focus; no pisa cinematic.
          try {
            localStorage.setItem(FOCUS_ACCENT_STORAGE_KEY, id)
          } catch {
            /* ignore */
          }
        } else {
          applyFocusAccent(id)
        }
        scheduleCloudSync({ delayMs: 2500 })
      },
    }),
    [themeId, uiLayout, focusAccent],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider')
  return ctx
}

export { THEMES, FOCUS_ACCENTS }
