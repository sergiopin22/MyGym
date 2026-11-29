import { useEffect, useState } from 'react'
import { CINEMATIC_ART_CHANGE_EVENT } from '../brand/cinematicCharacters'
import { getStoredCinematicAccent } from '../brand/cinematicAccent'
import { useTheme } from '../context/ThemeProvider'
import {
  CINEMATIC_LOGO_RED_SRC,
  CINEMATIC_LOGO_SRC,
  CINEMATIC_LOGO_WIDE_SRC,
} from '../ui/cinematicBrand'

interface AppBrandLogoProps {
  /** wide = wordmark más ancho (sidebar / headers) */
  variant?: 'mark' | 'wide' | 'css'
  className?: string
  imgClassName?: string
  alt?: string
}

/**
 * Logo de marca. En Focus deja el logo A (o mark CSS).
 * En Cinematic muestra el logo B oficial.
 */
export function AppBrandLogo({
  variant = 'mark',
  className = '',
  imgClassName = '',
  alt = 'MyGym',
}: AppBrandLogoProps) {
  const { uiLayout } = useTheme()
  const cinematic = uiLayout === 'cinematic'
  const [accent, setAccent] = useState(getStoredCinematicAccent)

  useEffect(() => {
    function sync() {
      setAccent(getStoredCinematicAccent())
    }
    window.addEventListener(CINEMATIC_ART_CHANGE_EVENT, sync)
    return () => window.removeEventListener(CINEMATIC_ART_CHANGE_EVENT, sync)
  }, [])

  if (!cinematic) {
    if (variant === 'css') {
      return (
        <span className={['b-logo', className].filter(Boolean).join(' ')}>
          <span className="b-logo__mark" style={{ fontFamily: 'var(--font-display)' }}>
            Mi Gym
          </span>
        </span>
      )
    }
    return (
      <img
        src="/brand/my-gym-logo.webp"
        alt={alt === 'MyGym' ? 'Mi Gym' : alt}
        className={['desktop-sidebar__brand-focus-logo', imgClassName]
          .filter(Boolean)
          .join(' ')}
      />
    )
  }

  if (variant === 'css') {
    return (
      <span className={['b-logo', className].filter(Boolean).join(' ')} aria-label={alt}>
        <span className="b-logo__mark">MyGym</span>
        <span className="b-logo__slash" aria-hidden />
        <span className="b-logo__slash" aria-hidden />
      </span>
    )
  }

  const src =
    accent === 'red'
      ? CINEMATIC_LOGO_RED_SRC
      : variant === 'wide'
        ? CINEMATIC_LOGO_WIDE_SRC
        : CINEMATIC_LOGO_SRC
  return (
    <span className={['b-logo desktop-sidebar__brand-b-logo', className]
      .filter(Boolean)
      .join(' ')}
    >
      <img
        src={src}
        alt={alt}
        className={[
          'b-logo__img',
          variant === 'wide' ? 'b-logo__img--wide' : '',
          imgClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    </span>
  )
}
