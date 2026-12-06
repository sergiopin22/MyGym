import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { PrPanel } from '../features/routines/PrPanel'
import { PlateCalcIcon } from '../features/tools/PlateCalculator'
import { useCinematicArt } from '../hooks/useCinematicArt'

interface CinematicBottomNavProps {
  showBackupBadge?: boolean
}

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path
        d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconDumbbell() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path
        d="M6 9v6M8 8v8M16 8v8M18 9v6M8 12h8M4 10.5v3M20 10.5v3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconChart() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path
        d="M5 19V9M10 19V5M15 19v-7M20 19v-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconTrophy() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path
        d="M8 4h8v4a4 4 0 0 1-8 0V4Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M8 6H5.5A2.5 2.5 0 0 0 5.5 11H8M16 6h2.5a2.5 2.5 0 0 1 0 5H16M10 16h4v2.5a1.5 1.5 0 0 1-1.5 1.5h-1A1.5 1.5 0 0 1 10 18.5V16Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconGear() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 3.5v2.2M12 18.3v2.2M4.9 7.1l1.6 1.6M17.5 15.3l1.6 1.6M3.5 12h2.2M18.3 12h2.2M4.9 16.9l1.6-1.6M17.5 8.7l1.6-1.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconTimer() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path
        d="M9 3.5h6M12 3.5V6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="12" cy="13" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 10v3.2l2.2 1.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconRun() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <circle cx="14.5" cy="5.5" r="1.7" fill="currentColor" />
      <path
        d="M7 20l2.2-4.2L13 14l2 3 3 1M9.2 15.8 7 12l3-2 3.5 1.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconCoach() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M5 19.5c1.4-3.2 3.8-4.8 7-4.8s5.6 1.6 7 4.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Llave inglesa (Lucide / ISC). */
function IconWrench() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" />
    </svg>
  )
}

function IconCloseFab() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path
        d="M7 7l10 10M17 7 7 17"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

const TABS: Array<{
  id: string
  to?: string
  end?: boolean
  label: string
  icon: ReactNode
  kind: 'path' | 'prs' | 'more'
}> = [
  { id: 'home', to: '/', end: true, label: 'Inicio', icon: <IconHome />, kind: 'path' },
  { id: 'routines', to: '/rutinas', label: 'Rutinas', icon: <IconDumbbell />, kind: 'path' },
  { id: 'history', to: '/historial', label: 'Historial', icon: <IconChart />, kind: 'path' },
  { id: 'prs', label: 'PRs', icon: <IconTrophy />, kind: 'prs' },
  { id: 'settings', to: '/progreso', label: 'Ajustes', icon: <IconGear />, kind: 'path' },
]

const MORE_LINKS: Array<{
  to: string
  label: string
  subtitle: string
  icon: ReactNode
}> = [
  {
    to: '/temporizador',
    label: 'Temporizador',
    subtitle: 'Descansos y calentamientos',
    icon: <IconTimer />,
  },
  {
    to: '/discos',
    label: 'Calculadora de discos',
    subtitle: 'Calcula los pesos por lado',
    icon: <PlateCalcIcon className="h-5 w-5" />,
  },
  {
    to: '/caminadora',
    label: 'Caminadora',
    subtitle: 'Cardio y sesiones',
    icon: <IconRun />,
  },
  {
    to: '/coach',
    label: 'Vista coach',
    subtitle: 'Enlace solo lectura',
    icon: <IconCoach />,
  },
  {
    to: '/historial/resumen-semanal',
    label: 'Resumen semanal',
    subtitle: 'Semana vs semana',
    icon: <IconChart />,
  },
]

export function CinematicBottomNav({
  showBackupBadge = false,
}: CinematicBottomNavProps) {
  const [prsOpen, setPrsOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const { art } = useCinematicArt('more')

  useEffect(() => {
    if (!moreOpen && !prsOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMoreOpen(false)
        setPrsOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moreOpen, prsOpen])

  useEffect(() => {
    setMoreOpen(false)
  }, [location.pathname])

  return (
    <>
      <div
        className={[
          'b-tools-fab-anchor',
          moreOpen ? 'b-tools-fab-anchor--open' : '',
          moreOpen || prsOpen ? 'b-tools-fab-anchor--hidden' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <button
          type="button"
          className={['b-tools-fab', moreOpen ? 'b-tools-fab--open' : '']
            .filter(Boolean)
            .join(' ')}
          aria-label={moreOpen ? 'Cerrar herramientas' : 'Herramientas'}
          aria-expanded={moreOpen}
          onClick={() => {
            setPrsOpen(false)
            setMoreOpen((open) => !open)
          }}
        >
          {moreOpen ? <IconCloseFab /> : <IconWrench />}
        </button>
      </div>

      <nav className="b-bottom-nav" aria-label="Navegación MyGym">
        <div className="b-bottom-nav__bar">
          {TABS.map((tab) => {
            if (tab.kind === 'prs') {
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={[
                    'b-bottom-nav__item',
                    prsOpen ? 'b-bottom-nav__item--active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => {
                    setMoreOpen(false)
                    setPrsOpen(true)
                  }}
                >
                  <span className="b-bottom-nav__icon">{tab.icon}</span>
                  <span className="b-bottom-nav__label">{tab.label}</span>
                </button>
              )
            }
            return (
              <NavLink
                key={tab.id}
                to={tab.to!}
                end={tab.end}
                className={({ isActive }) =>
                  [
                    'b-bottom-nav__item',
                    isActive && !prsOpen && !moreOpen
                      ? 'b-bottom-nav__item--active'
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' ')
                }
                onClick={() => setPrsOpen(false)}
              >
                <span className="b-bottom-nav__icon">{tab.icon}</span>
                <span className="b-bottom-nav__label">{tab.label}</span>
                {tab.id === 'settings' && showBackupBadge ? (
                  <span className="b-bottom-nav__badge" />
                ) : null}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {moreOpen ? (
        <div className="b-more-sheet" role="dialog" aria-modal="true" aria-label="Menú">
          <button
            type="button"
            className="b-more-sheet__scrim"
            aria-label="Cerrar menú"
            onClick={() => setMoreOpen(false)}
          />
          <div className="b-more-sheet__panel">
            <div className="b-more-sheet__hero" aria-hidden>
              <img
                src={art.src}
                alt=""
                style={{ objectPosition: art.objectPosition }}
              />
            </div>
            <div className="b-more-sheet__head">
              <div>
                <p className="b-more-sheet__kicker">// Menú</p>
                <h2 className="b-more-sheet__title">Navega por toda la app</h2>
              </div>
              <button
                type="button"
                className="b-more-sheet__close"
                onClick={() => setMoreOpen(false)}
              >
                Cerrar
              </button>
            </div>
            <ul className="b-more-sheet__list">
              {MORE_LINKS.map((link) => (
                <li key={link.to}>
                  <button
                    type="button"
                    className="b-more-sheet__item"
                    onClick={() => {
                      setMoreOpen(false)
                      navigate(link.to)
                    }}
                  >
                    <span className="b-more-sheet__item-icon">{link.icon}</span>
                    <span className="b-more-sheet__item-copy">
                      <span className="b-more-sheet__item-label">{link.label}</span>
                      <span className="b-more-sheet__item-sub">{link.subtitle}</span>
                    </span>
                    <span className="b-more-sheet__chev" aria-hidden>
                      ›
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {prsOpen ? (
        <div className="focus-prs-sheet focus-prs-sheet--reel" role="dialog" aria-modal="true">
          <button
            type="button"
            className="focus-prs-sheet__scrim"
            aria-label="Cerrar PRs"
            onClick={() => setPrsOpen(false)}
          />
          <div className="focus-prs-sheet__panel focus-prs-sheet__panel--reel">
            <PrPanel active onClose={() => setPrsOpen(false)} showCloseButton />
          </div>
        </div>
      ) : null}
    </>
  )
}
