import type { ReactNode } from 'react'
import { useTheme } from '../context/ThemeProvider'

interface PageHeaderProps {
  title: string
  subtitle?: string
  kicker?: string
  back?: ReactNode
  action?: ReactNode
  className?: string
  /** Conservado por la vista coach; Focus es el único layout. */
  forceFocus?: boolean
}

function cinematicKicker(kicker: string, title: string): string {
  const cleaned = kicker.replace(/^Focus(\s*·\s*)?/i, '').trim()
  return `// ${cleaned || title}`
}

export function PageHeader({
  title,
  subtitle,
  kicker = 'Focus',
  back,
  action,
  className = '',
}: PageHeaderProps) {
  const { uiLayout } = useTheme()
  const coachView =
    typeof document !== 'undefined' &&
    document.documentElement.dataset.coachView === '1'
  const cinematic = uiLayout === 'cinematic' && !coachView

  return (
    <header
      className={[
        'focus-page-header focus-page-header--active space-y-2 pt-2',
        cinematic ? 'b-page-header' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {back}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="focus-page-kicker">
            {cinematic ? cinematicKicker(kicker, title) : kicker}
          </p>
          <h1 className="focus-page-title font-display font-extrabold tracking-tight text-fg">
            {title}
          </h1>
          {subtitle ? <p className="focus-page-sub">{subtitle}</p> : null}
        </div>
        {action}
      </div>
    </header>
  )
}
