/** Acento del Diseño B. Independiente del personaje (Ippo / Asta). */

export type CinematicAccentId = 'blue' | 'red'

export const CINEMATIC_ACCENT_STORAGE_KEY = 'mi-gym-cinematic-accent'
export const DEFAULT_CINEMATIC_ACCENT: CinematicAccentId = 'blue'

/** Variables que cambian entre azul (defecto) y rojo. El resto del diseño no se toca. */
export const CINEMATIC_ACCENT_VARS: Record<
  CinematicAccentId,
  Record<string, string>
> = {
  blue: {
    '--color-chrome-soft': '#32a8ff',
    '--color-brand': '#007aff',
    '--color-brand-soft': 'rgba(0, 122, 255, 0.18)',
    '--color-brand-strong': '#32a8ff',
    '--color-accent': '#007aff',
    '--color-accent-strong': '#0055ff',
    '--color-progress': '#32a8ff',
    '--color-progress-soft': 'rgba(0, 122, 255, 0.16)',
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
  },
  red: {
    '--color-chrome-soft': '#FF5964',
    '--color-brand': '#FF303F',
    '--color-brand-soft': 'rgba(255, 48, 63, 0.18)',
    '--color-brand-strong': '#FF5964',
    '--color-accent': '#FF303F',
    '--color-accent-strong': '#B00020',
    '--color-progress': '#FF5964',
    '--color-progress-soft': 'rgba(255, 48, 63, 0.16)',
    '--b-blue-deep': '#B00020',
    '--b-blue-light': '#FF5964',
    '--b-cyan': '#FF5964',
    '--b-glow': '255, 48, 63',
    '--b-glow-deep': '176, 0, 32',
    '--b-glow-soft': '255, 89, 100',
    '--b-glow-cyan': '255, 120, 128',
    '--b-glow-mid': '176, 0, 32',
    '--b-glow-pale': '255, 160, 166',
    '--b-glow-ice': '255, 89, 100',
    '--b-glow-wash': '140, 0, 24',
  },
}

export function isCinematicAccentId(value: string): value is CinematicAccentId {
  return value === 'blue' || value === 'red'
}

export function getStoredCinematicAccent(): CinematicAccentId {
  try {
    const raw = localStorage.getItem(CINEMATIC_ACCENT_STORAGE_KEY)
    if (raw && isCinematicAccentId(raw)) return raw
  } catch {
    /* ignore */
  }
  return DEFAULT_CINEMATIC_ACCENT
}

export function applyCinematicAccent(accent: CinematicAccentId = getStoredCinematicAccent()) {
  const root = document.documentElement
  root.dataset.cinematicAccent = accent
  for (const [key, value] of Object.entries(CINEMATIC_ACCENT_VARS[accent])) {
    root.style.setProperty(key, value)
  }
}

export function setStoredCinematicAccent(accent: CinematicAccentId): void {
  try {
    localStorage.setItem(CINEMATIC_ACCENT_STORAGE_KEY, accent)
  } catch {
    /* ignore */
  }
  applyCinematicAccent(accent)
  try {
    window.dispatchEvent(new Event('mi-gym-cinematic-art-change'))
  } catch {
    /* ignore */
  }
}
