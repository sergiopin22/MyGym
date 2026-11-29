import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { ProgressBar } from '../../components/ProgressBar'
import {
  completeSession,
  cancelSession,
  getSessionById,
  skipLeftoverExercises,
  type SessionNewPR,
} from '../../db/repository'
import type { SessionSummary, WorkoutSession } from '../../types'
import { formatDuration, formatLongDateEs } from '../../utils/id'
import {
  getIncompleteWorkoutParts,
  getUnresolvedExercises,
  hasWorkingSets,
} from '../../utils/workout'
import { getDailyMotivationQuote } from '../../utils/dailyMotivation'
import { CopyCoachMessageButton } from '../history/CopyCoachMessageButton'
import { DailyQuoteBar } from './DailyQuoteBar'
import { PrTrophyPop } from './PrTrophyPop'
import {
  PrCountUpPop,
  sessionNewPrToCountUp,
  type PrCountUpPayload,
} from './PrCountUpPop'
import { WorkoutExerciseCard } from './WorkoutExerciseCard'
import {
  WorkoutPendingJump,
  WorkoutPendingRail,
  WorkoutPendingSheet,
} from './WorkoutPendingJump'
import { WorkoutPlateFab } from './WorkoutPlateFab'
import { WorkoutRestTimer } from './WorkoutRestTimer'
import { PageHeader } from '../../ui/PageHeader'
import { useTheme } from '../../context/ThemeProvider'
import { AppBrandLogo } from '../../components/AppBrandLogo'

export function WorkoutPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const { uiLayout } = useTheme()
  const cinematic = uiLayout === 'cinematic'
  const [session, setSession] = useState<WorkoutSession | null>(null)
  const [summary, setSummary] = useState<SessionSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [finishing, setFinishing] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [newPRs, setNewPRs] = useState<SessionNewPR[]>([])
  const [showPrPop, setShowPrPop] = useState(false)
  const [livePrPop, setLivePrPop] = useState<PrCountUpPayload | null>(null)
  const [pendingCursor, setPendingCursor] = useState(0)
  const [jumpDirection, setJumpDirection] = useState<'up' | 'down'>('down')
  const [pendingSheetOpen, setPendingSheetOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let alive = true
    if (!sessionId) return
    getSessionById(sessionId)
      .then((s) => {
        if (!alive) return
        if (!s) {
          setError('Sesión no encontrada')
          return
        }
        setSession(s)
        if (s.status === 'completed') {
          setSummary({
            sessionId: s.id,
            date: s.date,
            dayLabel: s.dayLabel,
            durationMs: s.durationMs ?? 0,
            completedExercises: s.exercises.filter((e) => e.status === 'completed').length,
            totalExercises: s.exercises.length,
            totalSetsCompleted: s.exercises.reduce(
              (acc, e) => acc + e.sets.filter((x) => x.completed).length,
              0,
            ),
            totalVolumeLb: s.exercises.reduce(
              (acc, e) =>
                acc +
                e.sets
                  .filter((x) => x.completed)
                  .reduce(
                    (sum, x) =>
                      sum +
                      (typeof x.weight === 'number' ? x.weight : 0) *
                        (typeof x.reps === 'number' ? x.reps : 0),
                    0,
                  ),
              0,
            ),
            muscleGroups: s.muscleGroups,
            isRecovery: s.isRecovery,
            recoveredDayLabel: s.recoveredDayLabel,
          })
        }
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : 'Error al cargar')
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

  const completedCount = exercises.filter((e) => e.status === 'completed').length
  const skippedCount = exercises.filter((e) => e.status === 'skipped').length
  const resolvedCount = completedCount + skippedCount
  const unresolved = useMemo(
    () => getUnresolvedExercises(exercises),
    [exercises],
  )
  const pendingCount = unresolved.length

  const dailyQuote = useMemo(() => {
    if (!session?.date) return null
    return getDailyMotivationQuote(session.date)
  }, [session?.date])

  useEffect(() => {
    setPendingCursor(0)
  }, [pendingCount, session?.id])

  useEffect(() => {
    if (pendingCount === 0) setPendingSheetOpen(false)
  }, [pendingCount])

  const pendingItems = useMemo(
    () => unresolved.map((ex) => ({ id: ex.id, name: ex.name })),
    [unresolved],
  )

  const refreshJumpDirection = useCallback(() => {
    if (unresolved.length === 0) {
      setJumpDirection('down')
      return
    }
    const next = unresolved[pendingCursor % unresolved.length]
    const target = document.getElementById(`workout-ex-${next.id}`)
    const scroller = scrollRef.current
    if (!target || !scroller) {
      setJumpDirection('down')
      return
    }
    const scrollerRect = scroller.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const mid = scrollerRect.top + scrollerRect.height * 0.35
    setJumpDirection(targetRect.top < mid ? 'up' : 'down')
  }, [unresolved, pendingCursor])

  useEffect(() => {
    refreshJumpDirection()
    const scroller = scrollRef.current
    if (!scroller) return
    scroller.addEventListener('scroll', refreshJumpDirection, { passive: true })
    return () => scroller.removeEventListener('scroll', refreshJumpDirection)
  }, [refreshJumpDirection])

  function jumpToExercise(exerciseId: string) {
    const target = document.getElementById(`workout-ex-${exerciseId}`)
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const index = unresolved.findIndex((ex) => ex.id === exerciseId)
    if (index >= 0) setPendingCursor(index + 1)
    window.setTimeout(() => refreshJumpDirection(), 320)
  }

  function jumpToNextPending() {
    if (unresolved.length === 0) return
    const index = pendingCursor % unresolved.length
    const next = unresolved[index]
    jumpToExercise(next.id)
  }

  async function handleFinish() {
    if (!session) return

    let current = session
    const leftover = getIncompleteWorkoutParts(current)
    if (leftover.incompleteSets > 0) {
      const preview = leftover.details.slice(0, 4).join('\n')
      const more =
        leftover.details.length > 4
          ? `\n… y ${leftover.details.length - 4} más`
          : ''
      const okSkip = window.confirm(
        `Faltan ${leftover.incompleteSets} serie(s) en ${leftover.incompleteExercises} ejercicio(s).\n\n${preview}${more}\n\n¿Guardar el entreno y omitir lo que falta?\nLo omitido no cuenta para PR ni para la última vez.`,
      )
      if (!okSkip) return
      try {
        current = await skipLeftoverExercises(current.id)
        setSession(current)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo omitir')
        return
      }
    } else {
      const ok = window.confirm(
        '¿Finalizar entrenamiento y guardarlo en el historial?',
      )
      if (!ok) return
    }

    if (!current.exercises.some(hasWorkingSets)) {
      setError('No hay series hechas. Si no entrenaste, cancela el entrenamiento.')
      window.alert(
        'No hay series hechas. Si no entrenaste, cancela el entrenamiento.',
      )
      return
    }

    setFinishing(true)
    setError(null)
    try {
      const result = await completeSession(current.id)
      setSession(result.session)
      setSummary(result.summary)
      if (result.newPRs.length > 0) {
        setNewPRs(result.newPRs)
        setShowPrPop(true)
        try {
          if (navigator.vibrate) navigator.vibrate([18, 40, 18])
        } catch {
          /* ignore */
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo finalizar')
    } finally {
      setFinishing(false)
    }
  }

  async function handleCancel() {
    if (!session) return
    const ok = window.confirm(
      '¿Estás seguro de cancelar este entrenamiento?\n\nSe borrará lo registrado en esta sesión (no quedará en el historial). Úsalo si lo iniciaste por error.',
    )
    if (!ok) return
    setCancelling(true)
    setError(null)
    try {
      await cancelSession(session.id)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cancelar')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto min-h-dvh max-w-lg lg:max-w-4xl px-4 pt-8">
        <p className="text-muted">Cargando entrenamiento…</p>
      </div>
    )
  }

  if (error && !session) {
    return (
      <div className="mx-auto min-h-dvh max-w-lg lg:max-w-4xl space-y-4 px-4 pt-8">
        <p className="text-danger">{error}</p>
        <Link to="/" className="font-semibold text-brand underline">
          Volver al inicio
        </Link>
      </div>
    )
  }

  if (!session) return null

  if (summary && session.status === 'completed') {
    return (
      <div className="app-safe-top mx-auto flex h-full max-h-full w-full max-w-lg lg:max-w-4xl flex-col overflow-hidden px-4">
        {showPrPop ? (
          <PrTrophyPop prs={newPRs} onClose={() => setShowPrPop(false)} />
        ) : null}

        <PageHeader
          kicker="Focus · Listo"
          title="Resumen"
          subtitle={`${summary.dayLabel} · ${formatLongDateEs(summary.date)}`}
          className="shrink-0 border-b border-line pb-3"
        />
        {summary.isRecovery ? (
          <span className="mt-2 inline-flex rounded-full bg-progress-soft px-3 py-1 text-xs font-bold text-progress">
            Recuperado
            {summary.recoveredDayLabel
              ? ` · ${summary.recoveredDayLabel}`
              : ''}
          </span>
        ) : null}

        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4"
          style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
        >
          {newPRs.length > 0 && !showPrPop ? (
            <button
              type="button"
              onClick={() => setShowPrPop(true)}
              className="mb-4 flex w-full items-center gap-3 rounded-2xl bg-success-soft px-4 py-3 text-left ring-1 ring-line transition active:scale-[0.99]"
            >
              <span className="text-2xl" aria-hidden>
                🏆
              </span>
              <span>
                <span className="block font-display text-base font-bold text-accent-strong">
                  {newPRs.length === 1
                    ? '¡Nuevo PR en esta sesión!'
                    : `¡${newPRs.length} PRs nuevos!`}
                </span>
                <span className="text-xs text-muted">Toca para verlos otra vez</span>
              </span>
            </button>
          ) : null}

          <Card className="space-y-4">
            <div className="focus-stat-grid">
              <div className="focus-stat">
                <span className="focus-stat__label">Duración</span>
                <span className="focus-stat__value">
                  {formatDuration(summary.durationMs)}
                </span>
              </div>
              <div className="focus-stat">
                <span className="focus-stat__label">Ejercicios</span>
                <span className="focus-stat__value">
                  {summary.completedExercises}/{summary.totalExercises}
                </span>
              </div>
              <div className="focus-stat">
                <span className="focus-stat__label">Series</span>
                <span className="focus-stat__value">
                  {summary.totalSetsCompleted}
                </span>
              </div>
            </div>
            {summary.muscleGroups.length ? (
              <p className="text-sm text-muted">{summary.muscleGroups.join(' · ')}</p>
            ) : null}
          </Card>

          <CopyCoachMessageButton session={session} fullWidth className="mt-4" />

          <ul className="mt-5 space-y-2">
            {exercises.map((ex) => (
              <li
                key={ex.id}
                className="flex items-center justify-between rounded-2xl bg-surface-elevated px-3 py-3 text-sm ring-1 ring-line"
              >
                <span className="font-medium">{ex.name}</span>
                <span>
                  {ex.status === 'completed'
                    ? '✅'
                    : ex.status === 'skipped'
                      ? '⏭'
                      : ex.sets.some((s) => s.completed)
                        ? '🟡'
                        : '⏳'}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 space-y-2">
            <Button fullWidth onClick={() => navigate('/historial')}>
              Ver historial
            </Button>
            <Button variant="ghost" fullWidth onClick={() => navigate('/')}>
              Volver al inicio
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app-safe-top mx-auto flex h-full max-h-full w-full max-w-lg lg:max-w-4xl flex-col overflow-hidden px-4">
      {livePrPop ? (
        <PrCountUpPop
          {...livePrPop}
          onClose={() => setLivePrPop(null)}
        />
      ) : null}
      <div className="focus-sticky-bar sticky top-0 z-20 -mx-4 shrink-0 bg-surface-elevated px-4 shadow-sm shadow-black/5">
        {dailyQuote ? <DailyQuoteBar quote={dailyQuote} /> : null}
        <header className="space-y-3 border-b border-line py-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Link to="/" className="text-sm font-semibold text-muted hover:text-ink">
                ← Inicio
              </Link>
              {cinematic ? (
                <div className="mt-2">
                  <AppBrandLogo variant="css" />
                </div>
              ) : (
                <p className="focus-page-kicker mt-1">Focus · Gym</p>
              )}
              <h1 className="focus-page-title font-display text-[1.85rem] font-extrabold tracking-tight">
                {session.dayLabel}
              </h1>
              <p className="mt-1 text-sm font-semibold text-fg">
                {formatLongDateEs(session.date)}
              </p>
              {session.isRecovery ? (
                <span className="mt-1 inline-flex rounded-full bg-progress-soft px-2.5 py-1 text-xs font-bold text-progress">
                  Recuperado
                  {session.recoveredDayLabel
                    ? ` · ${session.recoveredDayLabel}`
                    : ''}
                </span>
              ) : null}
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="text-sm text-muted">
                  {completedCount} de {exercises.length} ejercicios completados
                  {skippedCount > 0
                    ? ` · ${skippedCount} omitido${skippedCount === 1 ? '' : 's'}`
                    : ''}
                </p>
                {pendingCount > 0 ? (
                  <button
                    type="button"
                    className="workout-pending-chip"
                    aria-expanded={pendingSheetOpen}
                    onClick={() => setPendingSheetOpen((open) => !open)}
                  >
                    Faltan {pendingCount}
                    <span aria-hidden>▾</span>
                  </button>
                ) : null}
              </div>
              <WorkoutPendingRail
                items={pendingItems}
                onSelect={jumpToExercise}
              />
            </div>
          </div>
          <ProgressBar value={resolvedCount} max={Math.max(exercises.length, 1)} />
        </header>
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4"
        style={{ paddingBottom: 'max(12rem, calc(env(safe-area-inset-bottom) + 11rem))' }}
      >
        <div className="space-y-4">
          {exercises.map((exercise) => (
            <div
              key={exercise.id}
              id={`workout-ex-${exercise.id}`}
              className="workout-exercise-anchor"
            >
              <WorkoutExerciseCard
                session={session}
                exercise={exercise}
                onSessionChange={setSession}
                onLivePr={(pr) => setLivePrPop(sessionNewPrToCountUp(pr))}
              />
            </div>
          ))}
        </div>

        {error ? <p className="mt-4 text-sm font-medium text-danger">{error}</p> : null}

        <div className="mt-6 space-y-2">
          <Button
            fullWidth
            onClick={() => void handleFinish()}
            disabled={finishing || cancelling}
          >
            {finishing ? 'Guardando…' : 'Finalizar entrenamiento'}
          </Button>
          <Button
            variant="danger"
            fullWidth
            disabled={finishing || cancelling}
            onClick={() => void handleCancel()}
          >
            {cancelling ? 'Cancelando…' : 'Cancelar entrenamiento'}
          </Button>
          <p className="text-center text-xs text-muted">
            Se guarda en el historial al finalizar. Si te tienes que ir, omite lo
            que falte: no pisa el PR ni la última vez. Cancela solo si lo
            iniciaste por error.
          </p>
        </div>
      </div>
      <WorkoutRestTimer />
      <WorkoutPendingSheet
        open={pendingSheetOpen}
        items={pendingItems}
        onSelect={jumpToExercise}
        onClose={() => setPendingSheetOpen(false)}
      />
      <WorkoutPendingJump
        pendingCount={pendingCount}
        direction={jumpDirection}
        onJump={jumpToNextPending}
      />
      <WorkoutPlateFab />
    </div>
  )
}
