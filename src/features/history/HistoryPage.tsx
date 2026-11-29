import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { StatusBadge } from '../../components/StatusBadge'
import { useTheme } from '../../context/ThemeProvider'
import { useWeightUnit } from '../../context/WeightUnitProvider'
import {
  deleteCompletedSession,
  getExerciseHistory,
  getSessionDetail,
} from '../../db/repository'
import { useCinematicArt } from '../../hooks/useCinematicArt'
import type { WorkoutSession } from '../../types'
import { formatDuration } from '../../utils/id'
import { formatStrapsSuffix } from '../../utils/straps'
import { PageHeader } from '../../ui/PageHeader'
import { CopyCoachMessageButton } from './CopyCoachMessageButton'
import { HistoryList } from './HistoryList'

export function HistoryPage() {
  const { uiLayout } = useTheme()
  const cinematic = uiLayout === 'cinematic'
  const { art } = useCinematicArt('historial')

  return (
    <div className="space-y-5">
      {cinematic ? (
        <section className="b-hist-hero">
          <img
            key={art.src}
            src={art.src}
            alt=""
            className="b-hist-hero__art b-art-enter"
            style={{ objectPosition: art.objectPosition }}
          />
          <div className="b-hist-hero__mask" aria-hidden />
          <div className="b-hist-hero__copy b-copy-enter">
            <p className="b-hist-hero__kicker">// Archivo</p>
            <h1 className="b-hist-hero__title">Historial</h1>
            <p className="b-hist-hero__sub">
              Entrenamientos guardados. Copia el resumen o ábrelo en vista coach.
            </p>
          </div>
        </section>
      ) : (
        <PageHeader
          kicker="Focus · Archivo"
          title="Historial"
          subtitle="Entrenamientos guardados. Copia el resumen o ábrelo en vista coach."
        />
      )}

      <nav className="b-action-row" aria-label="Acciones de historial">
        <Link
          to="/historial"
          className="b-chip-link b-chip-link--active"
          aria-current="page"
        >
          Resumen
        </Link>
        <Link to="/historial/cargar-ejercicio" className="b-chip-link">
          Cargar ejercicio
        </Link>
        <Link to="/historial/cargar" className="b-chip-link">
          Cargar día
        </Link>
        <Link to="/coach" className="b-chip-link">
          Coach
        </Link>
      </nav>

      <HistoryList />
    </div>
  )
}

export function HistoryDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const { uiLayout } = useTheme()
  const cinematic = uiLayout === 'cinematic'
  const { art } = useCinematicArt('historial-detail')
  const { format } = useWeightUnit()
  const [session, setSession] = useState<WorkoutSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [exerciseName, setExerciseName] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let alive = true
    if (!sessionId) return
    getSessionDetail(sessionId)
      .then((s) => {
        if (alive) setSession(s ?? null)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [sessionId])

  const exercises = useMemo(
    () =>
      session
        ? [...session.exercises].sort((a, b) => a.order - b.order)
        : [],
    [session],
  )

  const detailStats = useMemo(() => {
    if (!session) {
      return { done: 0, total: 0, sets: 0 }
    }
    const done = session.exercises.filter((e) => e.status === 'completed').length
    const sets = session.exercises.reduce(
      (acc, e) => acc + e.sets.filter((s) => s.completed).length,
      0,
    )
    return {
      done,
      total: session.exercises.length,
      sets,
    }
  }, [session])

  if (loading) return <p className="pt-8 text-muted">Cargando…</p>
  if (!session) {
    return (
      <div className="space-y-3 pt-8">
        <p className="text-danger">Sesión no encontrada</p>
        <Link to="/historial" className="font-semibold text-brand underline">
          Volver
        </Link>
      </div>
    )
  }

  async function handleDelete() {
    if (!session) return
    const ok = window.confirm(
      `¿Eliminar este entrenamiento del ${new Date(session.date + 'T12:00:00').toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })}?\n\nSe quita del historial, del heatmap y de la meta. Los PR se recalculan. No se puede deshacer.`,
    )
    if (!ok) return
    setDeleting(true)
    try {
      await deleteCompletedSession(session.id)
      navigate('/historial', { replace: true })
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'No se pudo eliminar')
      setDeleting(false)
    }
  }

  if (exerciseName) {
    return (
      <ExerciseHistoryView
        name={exerciseName}
        onBack={() => setExerciseName(null)}
      />
    )
  }

  const dateLabel = new Date(session.date + 'T12:00:00').toLocaleDateString(
    'es-ES',
    {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
    },
  )

  if (cinematic) {
    return (
      <div className="b-hist-detail space-y-4">
        <section className="b-hist-detail-hero">
          <img
            key={art.src}
            src={art.src}
            alt=""
            className="b-hist-detail-hero__art b-art-enter"
            style={{ objectPosition: art.objectPosition }}
          />
          <div className="b-hist-detail-hero__mask" aria-hidden />
          <div className="b-hist-detail-hero__copy b-copy-enter">
            <Link to="/historial" className="b-hist-detail-hero__back">
              ← Historial
            </Link>
            <p className="b-hist-detail-hero__kicker">// Sesión</p>
            <h1 className="b-hist-detail-hero__title">{session.dayLabel}</h1>
            <p className="b-hist-detail-hero__meta">
              <span>{dateLabel}</span>
              {session.durationMs ? (
                <span>{formatDuration(session.durationMs)}</span>
              ) : null}
            </p>
            <div className="b-hist-detail-hero__tags">
              {session.isRecovery ? (
                <span className="b-hist-row__pill">
                  Recuperado
                  {session.recoveredDayLabel
                    ? ` · rutina del ${session.recoveredDayLabel}`
                    : ''}
                </span>
              ) : null}
              {session.isManualEntry ? (
                <span className="b-hist-row__pill b-hist-row__pill--soft">
                  Cargado a mano
                </span>
              ) : null}
              {session.editedAt ? (
                <span className="b-hist-row__pill b-hist-row__pill--soft">
                  Editado
                </span>
              ) : null}
            </div>
          </div>
        </section>

        <div className="b-hist-detail-stats">
          <div className="b-hist-detail-stat">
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
            <span className="b-hist-stat__value">
              {detailStats.done}/{detailStats.total}
            </span>
            <span className="b-hist-stat__label">Ejercicios</span>
          </div>
          <div className="b-hist-detail-stat">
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
            <span className="b-hist-stat__value">{detailStats.sets}</span>
            <span className="b-hist-stat__label">Series</span>
          </div>
          <div className="b-hist-detail-stat">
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
              {session.durationMs ? formatDuration(session.durationMs) : '—'}
            </span>
            <span className="b-hist-stat__label">Duración</span>
          </div>
        </div>

        <div className="b-hist-detail-actions">
          <CopyCoachMessageButton session={session} fullWidth />
          <Link
            to={`/historial/${session.id}/editar`}
            className="b-hist-action b-hist-action--ghost"
          >
            Editar entrenamiento
          </Link>
          <Button
            variant="danger"
            fullWidth
            disabled={deleting}
            onClick={() => void handleDelete()}
          >
            {deleting ? 'Eliminando…' : 'Eliminar entrenamiento'}
          </Button>
        </div>

        <section className="b-hist-ex">
          <header className="b-hist-ex__head">
            <h2>Ejercicios realizados</h2>
            <span>
              {detailStats.total} ejercicio
              {detailStats.total === 1 ? '' : 's'}
            </span>
          </header>
          <ul className="b-hist-ex__list">
            {exercises.map((ex) => (
              <li key={ex.id} className="b-hist-ex-card">
                <div className="b-hist-ex-card__top">
                  <span
                    className={[
                      'b-hist-ex-card__check',
                      ex.status === 'completed' ? 'b-hist-ex-card__check--on' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-hidden
                  >
                    {ex.status === 'completed' ? '✓' : ex.status === 'skipped' ? '✕' : '○'}
                  </span>
                  <div className="b-hist-ex-card__copy">
                    <h3>{ex.name}</h3>
                    <p>
                      {ex.status === 'skipped'
                        ? 'Omitido'
                        : `${ex.sets.filter((s) => s.completed).length} series`}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="b-hist-ex-card__link"
                    onClick={() => setExerciseName(ex.name)}
                  >
                    Ver historial ›
                  </button>
                </div>
                <ul className="b-hist-ex-card__sets">
                  {ex.status === 'skipped' && !ex.sets.some((s) => s.completed) ? (
                    <li className="b-hist-ex-card__empty">
                      No se hizo este día. Se mantiene el último registro.
                    </li>
                  ) : (
                    ex.sets.map((s) => (
                      <li key={s.id}>
                        <span>Serie {s.setNumber}{s.completed ? '' : ' (no)'}</span>
                        <span>
                          {format(s.weight)}
                        </span>
                        <span>× {s.reps ?? '—'} reps</span>
                        <span>RIR {s.rir ?? '—'}</span>
                        {formatStrapsSuffix(s.withStraps) ? (
                          <span className="b-hist-ex-card__strap">
                            {formatStrapsSuffix(s.withStraps).replace(/^ · /, '')}
                          </span>
                        ) : null}
                      </li>
                    ))
                  )}
                </ul>
                {ex.note ? (
                  <p className="b-hist-ex-card__note">
                    <span>Nota:</span> {ex.note}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="Focus · Sesión"
        title={session.dayLabel}
        subtitle={`${new Date(session.date + 'T12:00:00').toLocaleDateString('es-ES', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}${session.durationMs ? ` · ${formatDuration(session.durationMs)}` : ''}`}
        back={
          <Link
            to="/historial"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-muted hover:text-ink"
          >
            ← Historial
          </Link>
        }
      />
      <div className="flex flex-wrap gap-2">
          {session.isRecovery ? (
            <span className="inline-flex rounded-full bg-progress-soft px-3 py-1 text-xs font-bold text-progress">
              Recuperado
              {session.recoveredDayLabel
                ? ` · rutina del ${session.recoveredDayLabel}`
                : ''}
            </span>
          ) : null}
          {session.isManualEntry ? (
            <span className="inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-fg">
              Cargado a mano
            </span>
          ) : null}
          {session.editedAt ? (
            <span className="inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-fg">
              Editado ·{' '}
              {new Date(session.editedAt).toLocaleString('es-ES', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <CopyCoachMessageButton session={session} fullWidth />
          <Link
            to={`/historial/${session.id}/editar`}
            className="ui-btn ui-btn--secondary inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-chrome px-5 text-base font-semibold text-chrome-fg transition active:scale-[0.98]"
          >
            Editar entrenamiento
          </Link>
        </div>
        <Button
          variant="danger"
          fullWidth
          disabled={deleting}
          onClick={() => void handleDelete()}
        >
          {deleting ? 'Eliminando…' : 'Eliminar entrenamiento'}
        </Button>
      </div>

      <ul className="space-y-3">
        {exercises.map((ex) => (
          <li key={ex.id}>
            <Card className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold">{ex.name}</h2>
                  <StatusBadge status={ex.status} />
                </div>
                <button
                  type="button"
                  className="text-sm font-semibold text-brand"
                  onClick={() => setExerciseName(ex.name)}
                >
                  Ver historial
                </button>
              </div>
              <ul className="space-y-1 text-sm">
                {ex.status === 'skipped' && !ex.sets.some((s) => s.completed) ? (
                  <li className="rounded-xl bg-surface px-3 py-2 text-sm text-muted">
                    No se hizo este día. Se mantiene el último registro.
                  </li>
                ) : (
                  ex.sets.map((s) => (
                  <li
                    key={s.id}
                    className="flex justify-between rounded-xl bg-surface px-3 py-2 text-muted"
                  >
                    <span>Serie {s.setNumber}{s.completed ? '' : ' (no)'}</span>
                    <span className="font-medium text-ink">
                      {format(s.weight)} · {s.reps ?? '—'} · RIR {s.rir ?? '—'}
                      {formatStrapsSuffix(s.withStraps)}
                    </span>
                  </li>
                  ))
                )}
              </ul>
              {ex.note ? (
                <p className="rounded-xl bg-brand-soft px-3 py-2 text-sm text-fg">
                  <span className="font-semibold">Nota: </span>
                  {ex.note}
                </p>
              ) : null}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ExerciseHistoryView({
  name,
  onBack,
}: {
  name: string
  onBack: () => void
}) {
  const { format } = useWeightUnit()
  const [rows, setRows] = useState<
    Awaited<ReturnType<typeof getExerciseHistory>>
  >([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    getExerciseHistory(name)
      .then((data) => {
        if (alive) setRows(data)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [name])

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="Focus · Ejercicio"
        title={name}
        subtitle="Historial individual del ejercicio"
        back={
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-muted hover:text-ink"
          >
            ← Volver al detalle
          </button>
        }
      />

      {loading ? (
        <p className="text-muted">Cargando…</p>
      ) : rows.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">Sin registros previos.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.sessionId}>
              <Card className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    {new Date(row.date + 'T12:00:00').toLocaleDateString('es-ES', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  <StatusBadge status={row.status} />
                </div>
                <p className="text-sm text-muted">{row.dayLabel}</p>
                <ul className="space-y-1 text-sm">
                  {row.sets.map((s) => (
                    <li key={s.id} className="flex justify-between text-muted">
                      <span>S{s.setNumber}</span>
                      <span className="text-ink">
                        {format(s.weight)} · {s.reps ?? '—'} · RIR {s.rir ?? '—'}
                        {formatStrapsSuffix(s.withStraps)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
