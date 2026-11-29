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
    '--color-chrome-soft': '#ff6b78',
    '--color-brand': '#ff2d3a',
    '--color-brand-soft': 'rgba(255, 45, 58, 0.18)',
    '--color-brand-strong': '#ff6b78',
    '--color-accent': '#ff2d3a',
    '--color-accent-strong': '#d10f24',
    '--color-progress': '#ff5a68',
    '--color-progress-soft': 'rgba(255, 45, 58, 0.16)',
    '--b-blue-deep': '#d10f24',
    '--b-blue-light': '#ff6b78',
    '--b-cyan': '#ff8d98',
    '--b-glow': '255, 45, 58',
    '--b-glow-deep': '160, 16, 36',
    '--b-glow-soft': '255, 80, 96',
    '--b-glow-cyan': '255, 120, 132',
    '--b-glow-mid': '200, 24, 48',
    '--b-glow-pale': '255, 150, 160',
    '--b-glow-ice': '255, 90, 104',
    '--b-glow-wash': '190, 20, 40',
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
