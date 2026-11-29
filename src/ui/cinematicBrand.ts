/** Chrome de marca del Diseño B: logo in-app + favicon al activar cinematic. */

export const CINEMATIC_LOGO_SRC = '/design-b/brand/logo.png'
export const CINEMATIC_LOGO_WIDE_SRC = '/design-b/brand/logo-wide.png'
export const CINEMATIC_LOGO_RED_SRC = '/design-b/brand/logo-red.png'
export const CINEMATIC_APP_ICON_SRC = '/design-b/brand/app-icon.jpg'

const FOCUS_FAVICON_PNG = '/favicon.png'
const FOCUS_FAVICON_32 = '/favicon-32.png'
const FOCUS_APPLE_TOUCH = '/apple-touch-icon.png'
const FOCUS_THEME_COLOR = '#0a0908'

function upsertLink(rel: string, href: string, sizes?: string) {
  const selector = sizes
    ? `link[rel="${rel}"][sizes="${sizes}"]`
    : `link[rel="${rel}"]`
  let el = document.querySelector<HTMLLinkElement>(selector)
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    if (sizes) el.sizes = sizes
    document.head.appendChild(el)
  }
  el.href = href
}

/** Cambia favicon / apple-touch cuando el layout B está activo. */
export function applyCinematicChrome(active: boolean) {
  if (active) {
    upsertLink('icon', CINEMATIC_APP_ICON_SRC)
    upsertLink('icon', CINEMATIC_APP_ICON_SRC, '32x32')
    upsertLink('apple-touch-icon', CINEMATIC_APP_ICON_SRC)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', '#05070B')
    document.title = 'MyGym'
    return
  }

  upsertLink('icon', FOCUS_FAVICON_PNG)
  upsertLink('icon', FOCUS_FAVICON_32, '32x32')
  upsertLink('apple-touch-icon', FOCUS_APPLE_TOUCH)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', FOCUS_THEME_COLOR)
  document.title = 'Mi Gym'
}
