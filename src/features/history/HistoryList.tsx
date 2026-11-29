import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/Card'
import { useTheme } from '../../context/ThemeProvider'
import { useWeightUnit } from '../../context/WeightUnitProvider'
import { getHistory } from '../../db/repository'
import type { SessionSummary } from '../../types'
import { formatDuration } from '../../utils/id'
import { CopyCoachMessageButton } from './CopyCoachMessageButton'

interface HistoryListProps {
  onNavigate?: () => void
}

function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

function monthLabel(iso: string): string {
  const raw = new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', {
    month: 'long',
    year: 'numeric',
  })
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

function dayBadge(iso: string): { dow: string; day: string; mon: string } {
  const d = new Date(iso + 'T12:00:00')
  return {
    dow: d
      .toLocaleDateString('es-ES', { weekday: 'short' })
      .replace('.', '')
      .toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
    mon: d
      .toLocaleDateString('es-ES', { month: 'short' })
      .replace('.', '')
      .toUpperCase(),
  }
}

export function HistoryList({ onNavigate }: HistoryListProps) {
  const { uiLayout } = useTheme()
  const cinematic = uiLayout === 'cinematic'
  const { format } = useWeightUnit()
  const [items, setItems] = useState<SessionSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    getHistory()
      .then((rows) => {
        if (alive) setItems(rows)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const totals = useMemo(() => {
    let durationMs = 0
    let sets = 0
    for (const item of items) {
      durationMs += item.durationMs
      sets += item.totalSetsCompleted
    }
    return {
      sessions: items.length,
      durationMs,
      sets,
    }
  }, [items])

  const groups = useMemo(() => {
    const map = new Map<string, SessionSummary[]>()
    for (const item of items) {
      const key = monthKey(item.date)
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    }
    return [...map.entries()]
  }, [items])

  if (loading) {
    return (
      <p className="py-6 text-center text-sm text-muted">Cargando historial…</p>
    )
  }

  if (items.length === 0) {
    return (
      <Card>
        <p className="text-sm text-muted">
          Aún no hay sesiones completadas. Finaliza un entrenamiento,{' '}
          <Link
            to="/historial/cargar-ejercicio"
            className="font-semibold text-brand underline"
          >
            carga un ejercicio
          </Link>{' '}
          o{' '}
          <Link to="/historial/cargar" className="font-semibold text-brand underline">
            un día completo
          </Link>
          .
        </p>
      </Card>
    )
  }

  if (!cinematic) {
    return (
      <ul className="focus-journal">
        {items.map((item) => (
          <li key={item.sessionId} className="focus-journal__item">
            <Card className="space-y-3">
              <Link
                to={`/historial/${item.sessionId}`}
                className="block"
                onClick={onNavigate}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {new Date(item.date + 'T12:00:00').toLocaleDateString('es-ES', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'short',
                  })}
                </p>
                <h2 className="font-display text-xl font-bold tracking-tight">
                  {item.dayLabel}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {item.completedExercises}/{item.totalExercises} ejercicios ·{' '}
                  {item.totalSetsCompleted} series
                  {item.durationMs > 0
                    ? ` · ${formatDuration(item.durationMs)}`
                    : ''}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.isRecovery ? (
                    <span className="inline-flex rounded-full bg-progress-soft px-2.5 py-1 text-xs font-bold text-progress">
                      Recuperado
                      {item.recoveredDayLabel
                        ? ` · ${item.recoveredDayLabel}`
                        : ''}
                    </span>
                  ) : null}
                  {item.isManualEntry ? (
                    <span className="inline-flex rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-fg">
                      Cargado a mano
                    </span>
                  ) : null}
                  {item.editedAt ? (
                    <span className="inline-flex rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-fg">
                      Editado
                    </span>
                  ) : null}
                </div>
              </Link>
              <CopyCoachMessageButton summary={item} fullWidth />
            </Card>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="b-hist">
      <div className="b-hist-stats">
        <div className="b-hist-stat">
          <span className="b-hist-stat__icon" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path
                d="M6 9v6M8 8v8M16 8v8M18 9v6M8 12h8"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="b-hist-stat__value">{totals.sessions}</span>
          <span className="b-hist-stat__label">Entrenamientos</span>
        </div>
        <div className="b-hist-stat">
          <span className="b-hist-stat__icon" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <circle
                cx="12"
                cy="12"
                r="7.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M12 8v4l2.5 1.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="b-hist-stat__value">
            {totals.durationMs > 0 ? formatDuration(totals.durationMs) : '—'}
          </span>
          <span className="b-hist-stat__label">Tiempo total</span>
        </div>
        <div className="b-hist-stat">
          <span className="b-hist-stat__icon" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path
                d="M5 7h14M5 12h14M5 17h14"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="b-hist-stat__value">{totals.sets}</span>
          <span className="b-hist-stat__label">Series totales</span>
        </div>
      </div>

      {groups.map(([key, rows]) => (
        <section key={key} className="b-hist-month">
          <header className="b-hist-month__head">
            <span aria-hidden>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <rect
                  x="4"
                  y="5"
                  width="16"
                  height="15"
                  rx="2.2"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="M8 3.5v3.2M16 3.5v3.2M4 9.4h16"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h2>{monthLabel(rows[0]!.date)}</h2>
          </header>

          <ol className="b-hist-timeline">
            {rows.map((item, index) => {
              const badge = dayBadge(item.date)
              return (
                <li
                  key={item.sessionId}
                  className={[
                    'b-hist-row',
                    index === 0 ? 'b-hist-row--latest' : '',
                    item.isRecovery ? 'b-hist-row--recovery' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <Link
                    to={`/historial/${item.sessionId}`}
                    className="b-hist-row__hit"
                    onClick={onNavigate}
                  >
                    <span className="b-hist-row__date">
                      <span className="b-hist-row__dow">{badge.dow}</span>
                      <span className="b-hist-row__day">{badge.day}</span>
                      <span className="b-hist-row__mon">{badge.mon}</span>
                    </span>
                    <span className="b-hist-row__copy">
                      <span className="b-hist-row__title-row">
                        <span className="b-hist-row__title">{item.dayLabel}</span>
                        {item.isRecovery ? (
                          <span className="b-hist-row__pill">Recuperado</span>
                        ) : null}
                        {item.isManualEntry ? (
                          <span className="b-hist-row__pill b-hist-row__pill--soft">
                            Manual
                          </span>
                        ) : null}
                      </span>
                      <span className="b-hist-row__meta">
                        {item.completedExercises}/{item.totalExercises} ejercicios
                        {' · '}
                        {item.totalSetsCompleted} series
                      </span>
                      <span className="b-hist-row__metrics">
                        {item.durationMs > 0 ? (
                          <span>{formatDuration(item.durationMs)}</span>
                        ) : null}
                        <span>{item.totalSetsCompleted} series</span>
                        {item.totalVolumeLb > 0 ? (
                          <span>{format(item.totalVolumeLb)}</span>
                        ) : null}
                      </span>
                    </span>
                    <span className="b-hist-row__go" aria-hidden>
                      ▶
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
