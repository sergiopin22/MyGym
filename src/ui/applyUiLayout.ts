import {
  FOCUS_ACCENTS,
  getStoredFocusAccent,
  getStoredUiLayout,
  type FocusAccentId,
  type UiLayoutId,
  FOCUS_ACCENT_STORAGE_KEY,
  UI_LAYOUT_STORAGE_KEY,
} from './layoutMode'
import { applyCinematicChrome } from './cinematicBrand'
import {
  applyCinematicAccent,
  CINEMATIC_ACCENT_VARS,
} from '../brand/cinematicAccent'

const CINEMATIC_VARS: Record<string, string> = {
  '--font-sans': '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  '--font-display': '"Barlow Condensed", ui-sans-serif, system-ui, sans-serif',
  '--color-fg': '#f5f7fa',
  '--color-fg-muted': '#a4b0c3',
  '--color-chrome': '#152132',
  '--color-chrome-fg': '#f5f7fa',
  '--color-chrome-soft': '#32a8ff',
  '--color-surface': '#101620',
  '--color-surface-elevated': '#152132',
  '--color-line': '#26384d',
  '--color-brand': '#007aff',
  '--color-brand-soft': 'rgba(0, 122, 255, 0.18)',
  '--color-brand-strong': '#32a8ff',
  '--color-accent': '#007aff',
  '--color-accent-strong': '#0055ff',
  '--color-accent-fg': '#f5f7fa',
  '--color-pending': '#586579',
  '--color-progress': '#32a8ff',
  '--color-done': '#22c55e',
  '--color-success-soft': 'rgba(34, 197, 94, 0.16)',
  '--color-progress-soft': 'rgba(0, 122, 255, 0.16)',
  '--color-danger': '#ff526d',
  '--color-danger-strong': '#ff526d',
  '--color-danger-fg': '#ffffff',
  '--color-overlay': 'rgba(5, 7, 11, 0.78)',
  '--color-ink': 'var(--color-fg)',
  '--color-ink-soft': 'var(--color-chrome-soft)',
  '--color-muted': 'var(--color-fg-muted)',
  '--body-background':
    'linear-gradient(180deg, #05070B 0%, #080D15 55%, #05070B 100%)',
  /* Tokens exclusivos B */
  '--b-bg': '#05070b',
  '--b-bg-secondary': '#080d15',
  '--b-border': '#26384d',
  '--b-blue-deep': '#0055ff',
  '--b-blue-light': '#32a8ff',
  '--b-cyan': '#00d4ff',
  '--b-glow': '0, 122, 255',
  '--b-glow-deep': '0, 90, 210',
  '--b-glow-soft': '0, 140, 255',
  '--b-glow-cyan': '0, 168, 255',
  '--b-glow-mid': '0, 100, 220',
  '--b-glow-pale': '80, 180, 255',
  '--b-glow-ice': '0, 212, 255',
  '--b-glow-wash': '0, 85, 255',
  '--b-text-secondary': '#a4b0c3',
  '--b-text-disabled': '#586579',
  '--b-success': '#22c55e',
  '--b-danger': '#ff526d',
  '--b-rest': '#ff922b',
  '--b-gold': '#ffd166',
  '--b-font-body': '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  '--b-font-display': '"Barlow Condensed", ui-sans-serif, system-ui, sans-serif',
  '--b-font-logo': '"Montserrat", ui-sans-serif, system-ui, sans-serif',
  '--b-radius-sm': '12px',
  '--b-radius-md': '18px',
  '--b-radius-lg': '24px',
  '--b-radius-xl': '28px',
  '--b-page-padding': '20px',
  '--b-transition': '250ms',
  '--b-easing': 'cubic-bezier(0.22, 1, 0.36, 1)',
}

function clearInlineThemeVars(root: HTMLElement) {
  const keys = new Set<string>([
    ...Object.keys(FOCUS_ACCENTS.orange.vars),
    ...Object.keys(CINEMATIC_VARS),
    ...Object.keys(CINEMATIC_ACCENT_VARS.blue),
    ...Object.keys(CINEMATIC_ACCENT_VARS.red),
  ])
  for (const key of keys) {
    root.style.removeProperty(key)
  }
}

export function applyFocusAccent(accent: FocusAccentId) {
  const preset = FOCUS_ACCENTS[accent]
  const root = document.documentElement
  clearInlineThemeVars(root)
  root.dataset.uiLayout = 'focus'
  root.dataset.focusAccent = accent
  delete root.dataset.cinematic

  for (const [key, value] of Object.entries(preset.vars)) {
    root.style.setProperty(key, value)
  }

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', preset.metaColor)

  applyCinematicChrome(false)

  try {
    localStorage.setItem(FOCUS_ACCENT_STORAGE_KEY, accent)
    localStorage.setItem(UI_LAYOUT_STORAGE_KEY, 'focus')
  } catch {
    /* ignore */
  }
}

export function applyCinematicLayout() {
  const root = document.documentElement
  clearInlineThemeVars(root)
  root.dataset.uiLayout = 'cinematic'
  root.dataset.cinematic = '1'
  // Conserva el acento Focus guardado para cuando vuelvas a A.
  root.dataset.focusAccent = getStoredFocusAccent()

  for (const [key, value] of Object.entries(CINEMATIC_VARS)) {
    root.style.setProperty(key, value)
  }
  applyCinematicAccent()

  applyCinematicChrome(true)

  try {
    localStorage.setItem(UI_LAYOUT_STORAGE_KEY, 'cinematic')
  } catch {
    /* ignore */
  }
}

export function applyUiLayout(
  layout: UiLayoutId,
  accent = getStoredFocusAccent(),
) {
  if (layout === 'cinematic') {
    applyCinematicLayout()
    return
  }
  // classic → focus (legacy)
  applyFocusAccent(accent)
}

export function initUiLayout() {
  applyUiLayout(getStoredUiLayout(), getStoredFocusAccent())
}
