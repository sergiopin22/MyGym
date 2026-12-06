import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { ProgressBar } from '../../components/ProgressBar'
import {
  ensureDefaultRoutine,
  getActiveSession,
  getCompletedSessionToday,
  getRecoverableMissedDays,
  startSession,
  type RecoverableMissedDay,
} from '../../db/repository'
import type { Routine, RoutineDay, Weekday, WorkoutSession } from '../../types'
import {
  formatLongDateEs,
  formatShortDateEs,
  isoForWeekdayThisWeek,
  todayISODate,
  weekdayLabel,
} from '../../utils/id'
import { ConstancyGoalCard } from './ConstancyGoalCard'
import { BrandAvatarButton } from './BrandAvatarButton'
import { FocusGymHeatmap } from './FocusGymHeatmap'
import { RestDayToggle } from './RestDayToggle'
import { BackupReminderCard } from '../backup/BackupReminderCard'
import { WeeklySummaryBanner } from '../history/WeeklySummaryBanner'
import { WeeklySummaryHomeCard } from '../history/WeeklySummaryHomeCard'
import { DisplayNamePrompt } from '../settings/DisplayNamePrompt'
import { AppBrandLogo } from '../../components/AppBrandLogo'
import { useTheme } from '../../context/ThemeProvider'
import { useCinematicArt } from '../../hooks/useCinematicArt'
import { CinematicHoyExtras } from './CinematicHoyExtras'
import { CinematicSemana } from './CinematicSemana'
import { CinematicMeta } from './CinematicMeta'
import { CinematicLookSheet } from './CinematicLookSheet'

function sortDays(days: RoutineDay[]): RoutineDay[] {
  const order = [1, 2, 3, 4, 5, 6, 0]
  return [...days].sort(
    (a, b) => order.indexOf(a.weekday) - order.indexOf(b.weekday),
  )
}

function FocusPosterHero({
  progressPct,
  weekday,
  dateLabel,
  dayLabel,
  muscles,
  kicker = 'Arena · Hoy',
}: {
  progressPct: number
  weekday: Weekday
  dateLabel: string
  dayLabel: string
  muscles: string[]
  kicker?: string
}) {
  const [ringPct, setRingPct] = useState(0)

  useEffect(() => {
    setRingPct(0)
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setRingPct(progressPct)
      return
    }
    let inner = 0
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => {
        setRingPct(progressPct)
      })
    })
    return () => {
      window.cancelAnimationFrame(outer)
      window.cancelAnimationFrame(inner)
    }
  }, [progressPct])

  const turn = Math.max(0, Math.min(1, ringPct / 100))

  return (
    <section className="focus-poster">
      <div className="focus-poster__orb">
        <div className="focus-poster__orb-motion">
          <BrandAvatarButton size="poster" />
          <div
            className="focus-poster__ring"
            style={{ ['--focus-pct' as string]: `${ringPct}%` }}
            aria-hidden
          />
          {ringPct > 0 ? (
            <div
              className="focus-poster__spark-track"
              style={{ ['--focus-turn' as string]: String(turn) }}
              aria-hidden
            >
              <span className="focus-poster__spark" />
            </div>
          ) : null}
        </div>
      </div>
      <p className="focus-home-kicker">{kicker}</p>
      <h1 className="focus-home-title text-fg">{weekdayLabel(weekday)}</h1>
      <p className="mt-1 text-base font-bold text-fg">{dateLabel}</p>
      <p className="focus-page-sub">
        {dayLabel}
        {muscles.length ? ` · ${muscles.join(' · ')}` : ''}
      </p>
      <p className="focus-poster__pct" aria-live="polite">
        {progressPct}% del día
      </p>
    </section>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const { uiLayout } = useTheme()
  const cinematic = uiLayout === 'cinematic'
  const { art, artFor } = useCinematicArt('hoy')
  const semanaArt = artFor('semana')
  const metaArt = artFor('meta')
  const todayWeekday = new Date().getDay() as Weekday
  const [routine, setRoutine] = useState<Routine | null>(null)
  const [activeSession, setActiveSession] = useState<WorkoutSession | undefined>()
  const [completedToday, setCompletedToday] = useState<WorkoutSession | undefined>()
  const [selectedWeekday, setSelectedWeekday] = useState<Weekday>(todayWeekday)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [recoveryDay, setRecoveryDay] = useState<RoutineDay | null>(null)
  const [recoveryDate, setRecoveryDate] = useState<string | null>(null)
  const [missedDays, setMissedDays] = useState<RecoverableMissedDay[]>([])
  const [goalRefresh, setGoalRefresh] = useState(0)
  const [focusDeck, setFocusDeck] = useState<'hoy' | 'semana' | 'meta'>('hoy')
  const [lookOpen, setLookOpen] = useState(false)
  const [weekExpanded, setWeekExpanded] = useState<Weekday | null>(todayWeekday)
  const [posterEnterKey, setPosterEnterKey] = useState(0)
  const todayChipRef = useRef<HTMLButtonElement | null>(null)
  const todayLocatePlayedRef = useRef(false)

  useEffect(() => {
    let alive = true
    Promise.all([
      ensureDefaultRoutine(),
      getActiveSession(),
      getCompletedSessionToday(),
    ])
      .then(([r, session, done]) => {
        if (!alive) return
        setRoutine(r)
        setActiveSession(session)
        setCompletedToday(done)
        if (session && uiLayout !== 'cinematic') {
          const sessionDay = r.days.find((d) => d.id === session.routineDayId)
          if (sessionDay) setSelectedWeekday(sessionDay.weekday)
        } else if (!session) {
          setSelectedWeekday(todayWeekday)
        }
      })
      .catch((err: unknown) => {
        if (alive) {
          setError(err instanceof Error ? err.message : 'Error al cargar')
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [todayWeekday, uiLayout])

  useEffect(() => {
    if (loading || !routine || todayLocatePlayedRef.current) return
    todayLocatePlayedRef.current = true
    // Espera al paint del chip "Hoy" para scroll + animación
    const frame = window.requestAnimationFrame(() => {
      todayChipRef.current?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      })
    })
    return () => {
      window.cancelAnimationFrame(frame)
    }
  }, [loading, routine])

  useEffect(() => {
    if (loading) return
    let alive = true
    getRecoverableMissedDays()
      .then((days) => {
        if (alive) setMissedDays(days)
      })
      .catch(() => {
        if (alive) setMissedDays([])
      })
    return () => {
      alive = false
    }
  }, [loading, goalRefresh, todayWeekday, completedToday?.id])

  const days = useMemo(
    () => (routine ? sortDays(routine.days) : []),
    [routine],
  )

  const selectedDay = useMemo(() => {
    if (recoveryDay) return recoveryDay
    return days.find((d) => d.weekday === selectedWeekday) ?? days[0]
  }, [days, selectedWeekday, recoveryDay])

  const todayDay = useMemo(
    () => days.find((d) => d.weekday === todayWeekday),
    [days, todayWeekday],
  )

  const isRecoveryMode = Boolean(recoveryDay)
  const isTodaySelected = recoveryDay
    ? false
    : selectedWeekday === todayWeekday
  const isRestDay = Boolean(selectedDay?.isRestDay) && !isRecoveryMode

  const sessionForSelected =
    activeSession && selectedDay && activeSession.routineDayId === selectedDay.id
      ? activeSession
      : undefined

  const completedTodayForSelected =
    completedToday &&
    selectedDay &&
    completedToday.routineDayId === selectedDay.id &&
    isTodaySelected &&
    !completedToday.isRecovery
      ? completedToday
      : undefined

  const displayExercises =
    sessionForSelected?.exercises ??
    completedTodayForSelected?.exercises ??
    selectedDay?.exercises ??
    []

  const completedCount = displayExercises.filter(
    (e) =>
      'status' in e && (e.status === 'completed' || e.status === 'skipped'),
  ).length
  const totalCount = displayExercises.length
  const plannedSets = displayExercises.reduce((sum, ex) => {
    if ('targetSets' in ex && typeof ex.targetSets === 'number') {
      return sum + ex.targetSets
    }
    if ('sets' in ex && Array.isArray(ex.sets)) return sum + ex.sets.length
    return sum
  }, 0)
  const estMinutes = Math.max(
    25,
    Math.round(Math.max(plannedSets, totalCount) * 2.5),
  )
  const estLabel =
    estMinutes >= 60
      ? `~ ${Math.floor(estMinutes / 60)}h ${String(estMinutes % 60).padStart(2, '0')}m`
      : `~ ${estMinutes}m`

  const todayDone =
    Boolean(completedToday) &&
    !completedToday?.isRecovery &&
    (!todayDay || completedToday?.routineDayId === todayDay.id)

  const todayIso = todayISODate()
  const selectedDateIso = isRecoveryMode
    ? (recoveryDate ?? isoForWeekdayThisWeek(selectedWeekday))
    : activeSession && sessionForSelected
      ? activeSession.date
      : completedTodayForSelected
        ? completedTodayForSelected.date
        : isoForWeekdayThisWeek(selectedWeekday)
  const selectedDateLabel = formatLongDateEs(selectedDateIso)
  const todayDateLabel = formatLongDateEs(todayIso)

  function handleDayUpdated(updated: RoutineDay) {
    setRoutine((prev) =>
      prev
        ? {
            ...prev,
            days: prev.days.map((d) => (d.id === updated.id ? updated : d)),
          }
        : prev,
    )
  }

  function handleSelectRecoveryDay(day: RoutineDay, date: string) {
    setRecoveryDay(day)
    setRecoveryDate(date)
    setSelectedWeekday(day.weekday)
    setError(null)
  }

  function handleClearRecovery() {
    setRecoveryDay(null)
    setRecoveryDate(null)
    setSelectedWeekday(todayWeekday)
  }

  async function handleStartOrContinue() {
    if (!selectedDay) return
    setStarting(true)
    setError(null)
    try {
      if (activeSession) {
        navigate(`/entrenar/${activeSession.id}`)
        return
      }
      if (isRecoveryMode) {
        if (selectedDay.isRestDay) {
          setError('Ese día está marcado como descanso.')
          return
        }
        if (selectedDay.exercises.length === 0) {
          setError('Este día no tiene ejercicios. Agrégalos en Rutinas.')
          return
        }
        const session = await startSession(selectedDay.id, routine?.id, {
          recovery: true,
        })
        setActiveSession(session)
        setGoalRefresh((n) => n + 1)
        navigate(`/entrenar/${session.id}`)
        return
      }
      if (!isTodaySelected) {
        setError(`Solo puedes entrenar el día de hoy (${weekdayLabel(todayWeekday)}).`)
        return
      }
      if (todayDone) {
        setError('Ya completaste el entrenamiento de hoy.')
        return
      }
      if (selectedDay.isRestDay) {
        setError('Este día está marcado como descanso.')
        return
      }
      if (selectedDay.exercises.length === 0) {
        setError('Este día no tiene ejercicios. Agrégalos en Rutinas.')
        return
      }
      const session = await startSession(selectedDay.id, routine?.id)
      setActiveSession(session)
      navigate(`/entrenar/${session.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar')
    } finally {
      setStarting(false)
    }
  }

  if (loading) return <p className="pt-8 text-muted focus-section-pad">Cargando tu gimnasio…</p>

  const sessionActions = (
    <>
      {error ? <p className="text-sm font-medium text-danger">{error}</p> : null}

      {activeSession ? (
        <div className="space-y-2">
          <p className="text-center text-sm font-semibold text-fg">
            {formatLongDateEs(activeSession.date)}
          </p>
          <Button fullWidth onClick={() => void handleStartOrContinue()} disabled={starting}>
            {starting ? 'Abriendo…' : 'Continuar entrenamiento'}
          </Button>
        </div>
      ) : completedTodayForSelected || (todayDone && isTodaySelected) ? (
        <div className="space-y-2">
          <p className="text-center text-sm font-semibold text-fg">
            {formatLongDateEs((completedTodayForSelected ?? completedToday)!.date)}
          </p>
          <Button
            fullWidth
            variant="secondary"
            onClick={() =>
              navigate(
                `/historial/${(completedTodayForSelected ?? completedToday)?.id}`,
              )
            }
          >
            Ver entrenamiento de hoy
          </Button>
        </div>
      ) : isRecoveryMode && !isRestDay ? (
        <div className="space-y-2">
          <p className="text-center text-sm font-semibold text-fg">
            Te faltó el {selectedDateLabel}
          </p>
          <Button
            fullWidth
            onClick={() => void handleStartOrContinue()}
            disabled={starting || (selectedDay?.exercises.length ?? 0) === 0}
          >
            {starting
              ? 'Abriendo…'
              : `Empezar · ${weekdayLabel(recoveryDay!.weekday)} ${formatShortDateEs(selectedDateIso)}`}
          </Button>
        </div>
      ) : isTodaySelected && !isRestDay ? (
        <div className="space-y-2">
          <p className="text-center text-sm font-semibold text-fg">
            Hoy · {todayDateLabel}
          </p>
          <Button
            fullWidth
            onClick={() => void handleStartOrContinue()}
            disabled={starting || (selectedDay?.exercises.length ?? 0) === 0}
          >
            {starting ? 'Abriendo…' : 'Comenzar entrenamiento'}
          </Button>
        </div>
      ) : null}
    </>
  )

  const recoveryBanner =
    missedDays.length > 0 || isRecoveryMode ? (
      <div className="space-y-2 rounded-2xl bg-brand-soft px-3 py-3">
        <p className="text-sm font-semibold text-fg">
          {isRecoveryMode
            ? `Vas a recuperar el ${selectedDateLabel}`
            : 'Recuperar un día que te faltó'}
        </p>
        <p className="text-xs text-muted">
          {isRecoveryMode
            ? 'Al comenzar verás esa rutina (peso, reps y RIR). El de hoy queda pendiente si no lo haces después.'
            : 'Cualquier día puedes recuperar 1 fallo de esta semana. Elige el día y empieza ese entrenamiento.'}
        </p>
        {missedDays.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {missedDays.map((item) => {
              const selected = recoveryDay?.id === item.day.id
              return (
                <button
                  key={item.day.id}
                  type="button"
                  onClick={() =>
                    selected
                      ? handleClearRecovery()
                      : handleSelectRecoveryDay(item.day, item.date)
                  }
                  className={[
                    'min-h-11 rounded-xl px-3 text-sm font-semibold ring-1 transition',
                    selected
                      ? 'bg-chrome text-chrome-fg ring-chrome'
                      : 'bg-surface text-fg ring-line',
                  ].join(' ')}
                >
                  {weekdayLabel(item.day.weekday)} · {formatShortDateEs(item.date)}
                  {selected ? ' · seleccionado' : ''}
                </button>
              )
            })}
          </div>
        ) : null}
        {isRecoveryMode ? (
          <button
            type="button"
            className="text-xs font-semibold text-brand underline"
            onClick={handleClearRecovery}
          >
            Cancelar recuperación
          </button>
        ) : null}
        <Link
          to="/historial/cargar"
          className="block text-xs font-semibold text-brand underline"
        >
          ¿Ya lo hiciste y no quedó registrado? Cárgalo a mano
        </Link>
      </div>
    ) : (
      <p className="text-xs text-muted">
        Si un día entrenaste y la app no guardó nada,{' '}
        <Link to="/historial/cargar" className="font-semibold text-brand underline">
          carga el entreno a mano
        </Link>
        .
      </p>
    )

  const sessionBody = (
    <>
      {isRestDay && !sessionForSelected && !completedTodayForSelected ? (
        <div className="b-runway-rest focus-runway__empty space-y-2 text-center py-2">
          <span className="b-runway-rest__icon text-4xl" aria-hidden>
            {cinematic ? (
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none">
                <circle
                  cx="8"
                  cy="7.2"
                  r="2"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="M4 18.2V12A2.2 2.2 0 0 1 6.2 9.8H20v8.4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M4 14.2h16M4 18.2h16"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              '😴'
            )}
          </span>
          <h2 className="b-runway-rest__title font-display text-xl font-bold">
            Día de descanso
          </h2>
          <p className="b-runway-rest__sub text-sm text-muted">
            {isTodaySelected
              ? `Hoy (${todayDateLabel}) no toca gym. Descansa y vuelve fuerte el próximo entreno.`
              : `${selectedDateLabel} está marcado como descanso.`}
          </p>
        </div>
      ) : (
        <>
          <div>
            {isRecoveryMode ? (
              <p className="mb-2 inline-flex rounded-full bg-progress-soft px-3 py-1 text-xs font-bold text-progress">
                Recuperar · {selectedDateLabel}
              </p>
            ) : null}
            <h2 className="font-display text-xl font-bold">
              {selectedDay?.label ?? 'Sin día'}
            </h2>
            <p className="mt-1 text-sm font-semibold text-fg">
              {selectedDateLabel}
            </p>
            <p className="mt-1 text-sm text-muted">
              {selectedDay?.muscleGroups.length
                ? selectedDay.muscleGroups.join(' · ')
                : 'Sin grupos musculares — configúralos en Rutinas'}
            </p>
          </div>

          {completedTodayForSelected ? (
            <p className="rounded-2xl bg-success-soft px-3 py-3 text-sm font-semibold text-accent-strong">
              ✅ Completado el {formatLongDateEs(completedTodayForSelected.date)}
            </p>
          ) : null}

          {isRecoveryMode ? (
            <p className="rounded-2xl bg-brand-soft px-3 py-3 text-sm text-fg">
              Te faltó el <strong>{selectedDateLabel}</strong>. Al comenzar
              verás todas las máquinas de ese día. Hoy es {todayDateLabel}; tú
              decides si lo recuperas ahora o no. En el historial quedará como
              recuperado.
            </p>
          ) : !isTodaySelected ? (
            <p className="rounded-2xl bg-brand-soft px-3 py-3 text-sm text-fg">
              Estás viendo la rutina del {selectedDateLabel}. Para entrenar usa
              el día de hoy ({todayDateLabel}) o recupera un día que te faltó.
            </p>
          ) : null}

          <ProgressBar
            value={
              completedTodayForSelected
                ? totalCount
                : completedCount
            }
            max={Math.max(totalCount, 1)}
            label={
              completedTodayForSelected
                ? `${totalCount} de ${totalCount} ejercicios`
                : `${completedCount} de ${totalCount} ejercicios`
            }
          />

          {selectedDay && displayExercises.length > 0 ? (
            <ul className="space-y-2">
              {[...displayExercises]
                .sort((a, b) => a.order - b.order)
                .map((ex) => {
                  const status =
                    'status' in ex ? ex.status : ('pending' as const)
                  const mark =
                    status === 'completed'
                      ? '✅'
                      : status === 'skipped'
                        ? '⏭'
                      : status === 'in_progress'
                        ? '🟡'
                        : '⏳'
                  return (
                    <li
                      key={ex.id}
                      className="focus-list-row flex items-center justify-between gap-2 rounded-2xl bg-surface px-3 py-2.5 text-sm"
                    >
                      <span className="truncate font-medium">{ex.name}</span>
                      <span aria-hidden>{mark}</span>
                    </li>
                  )
                })}
            </ul>
          ) : (
            <p className="rounded-2xl bg-surface px-3 py-3 text-sm text-muted">
              Este día está vacío.{' '}
              {selectedDay ? (
                <Link
                  to={`/rutinas/${selectedDay.id}`}
                  className="font-semibold text-brand underline"
                >
                  Agregar ejercicios
                </Link>
              ) : null}
            </p>
          )}
        </>
      )}

      {activeSession && !sessionForSelected ? (
        <p className="rounded-2xl bg-brand-soft px-3 py-3 text-sm text-ink">
          Tienes un entrenamiento en curso ({activeSession.dayLabel}) del{' '}
          {formatLongDateEs(activeSession.date)}. Continúalo o cancélalo desde
          ahí.
        </p>
      ) : null}

      {sessionActions}
    </>
  )

    const progressPct =
      totalCount <= 0
        ? 0
        : Math.round(
            ((completedTodayForSelected ? totalCount : completedCount) /
              Math.max(totalCount, 1)) *
              100,
          )

    const ctaLabel = starting
      ? 'Abriendo…'
      : activeSession
        ? 'Continuar entrenamiento'
        : completedTodayForSelected || (todayDone && isTodaySelected)
          ? 'Ver entrenamiento de hoy'
          : 'Comenzar entrenamiento'

    function handlePrimaryCta() {
      if (activeSession) {
        void handleStartOrContinue()
        return
      }
      if (completedTodayForSelected || (todayDone && isTodaySelected)) {
        navigate(
          `/historial/${(completedTodayForSelected ?? completedToday)?.id}`,
        )
        return
      }
      if ((isTodaySelected || isRecoveryMode) && !isRestDay) {
        void handleStartOrContinue()
      }
    }

    const showPrimaryCta =
      Boolean(activeSession) ||
      Boolean(completedTodayForSelected || (todayDone && isTodaySelected)) ||
      ((isTodaySelected || isRecoveryMode) && !isRestDay)

    const activeProgressPct = (() => {
      if (!activeSession) return 0
      const ex = activeSession.exercises
      if (ex.length === 0) return 0
      const done = ex.filter(
        (e) => e.status === 'completed' || e.status === 'skipped',
      ).length
      return Math.round((done / ex.length) * 100)
    })()

    const weekPanel = (
      <>
        {selectedDay && routine && isTodaySelected ? (
          <RestDayToggle
            day={selectedDay}
            routineId={routine.id}
            compact
            disabled={todayDone}
            disabledReason={
              todayDone
                ? 'Ya entrenaste hoy: no puedes marcarlo como descanso.'
                : undefined
            }
            onChange={handleDayUpdated}
          />
        ) : null}
        {sessionBody}
      </>
    )

    function handleToggleWeekDay(day: RoutineDay) {
      if (weekExpanded === day.weekday) {
        setWeekExpanded(null)
        return
      }
      if (recoveryDay && day.id !== recoveryDay.id) {
        handleClearRecovery()
      }
      setSelectedWeekday(day.weekday)
      setWeekExpanded(day.weekday)
    }

    return (
      <>
      <div
        className="focus-home focus-arena"
        data-deck={focusDeck}
      >
        {cinematic ? (
          <header className="b-home-chrome">
            <div className="b-home-chrome__bar">
              <AppBrandLogo
                variant="wide"
                imgClassName="h-[1.85rem] w-auto max-w-[11rem]"
              />
              <div className="b-home-chrome__right">
                <button
                  type="button"
                  className="b-home-chrome__bell"
                  aria-label="Ajustes y avisos"
                  onClick={() => navigate('/progreso')}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
                    <path
                      d="M15.5 17.5H8.5m7 0a3.5 3.5 0 0 1-7 0m7 0H18a1 1 0 0 0 1-1v-.4c0-.4-.1-.7-.4-1L17 13.5V10a5 5 0 0 0-10 0v3.5L5.4 15.1c-.3.3-.4.6-.4 1v.4a1 1 0 0 0 1 1h1.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  className="b-home-chrome__avatar"
                  aria-label="Personaje y color"
                  onClick={() => setLookOpen(true)}
                >
                  <img
                    src={art.src}
                    alt=""
                    style={{ objectPosition: art.objectPosition }}
                  />
                </button>
              </div>
            </div>
            <nav className="b-home-chrome__tabs" aria-label="Secciones">
              {(
                [
                  { id: 'hoy', label: 'Hoy' },
                  { id: 'semana', label: 'Semana' },
                  { id: 'meta', label: 'Meta' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={[
                    'b-home-chrome__tab',
                    focusDeck === tab.id ? 'b-home-chrome__tab--active' : '',
                  ].join(' ')}
                  aria-pressed={focusDeck === tab.id}
                  onClick={() => {
                    setFocusDeck(tab.id)
                    if (tab.id === 'hoy') {
                      setPosterEnterKey((k) => k + 1)
                      if (!recoveryDay) setSelectedWeekday(todayWeekday)
                    }
                    if (tab.id === 'semana' && !recoveryDay) {
                      setWeekExpanded(null)
                    }
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </header>
        ) : (
          <nav className="focus-deck" aria-label="Secciones Focus">
            {(
              [
                { id: 'hoy', label: 'Hoy' },
                { id: 'semana', label: 'Semana' },
                { id: 'meta', label: 'Meta' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={[
                  'focus-deck__tab',
                  focusDeck === tab.id ? 'focus-deck__tab--active' : '',
                ].join(' ')}
                aria-pressed={focusDeck === tab.id}
                onClick={() => {
                  setFocusDeck(tab.id)
                  if (tab.id === 'hoy') setPosterEnterKey((k) => k + 1)
                }}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        )}

        {focusDeck === 'hoy' ? (
          <>
            {cinematic ? (
              <section className="b-home-cinematic-only">
                <div className="b-hero-card">
                  <img
                    key={art.src}
                    className="b-hero-card__art b-art-enter"
                    src={art.src}
                    alt=""
                    style={{ objectPosition: art.objectPosition }}
                  />
                  <div className="b-hero-card__mask" aria-hidden />
                  <div className="b-hero-card__copy b-copy-enter">
                    <p className="b-hero-card__kicker">
                      {isRecoveryMode
                        ? '// Recuperar'
                        : '// Entrenamiento de hoy'}
                    </p>
                    <h2 className="b-hero-card__title">
                      {selectedDay?.label ?? 'Sin día'}
                    </h2>
                    <p className="b-hero-card__sub">
                      {(selectedDay?.muscleGroups ?? []).join(' · ') ||
                        'Sin grupos musculares'}
                    </p>
                  </div>
                </div>

                <div className="b-stat-row">
                  <div className="b-stat">
                    <span className="b-stat__icon" aria-hidden>
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                        <path
                          d="M6 9v6M8 8v8M16 8v8M18 9v6M8 12h8"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <span className="b-stat__value">
                      {totalCount} Ejercicios
                    </span>
                  </div>
                  <div className="b-stat">
                    <span className="b-stat__icon" aria-hidden>
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                        <path
                          d="M5 7h14M5 12h14M5 17h14"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <span className="b-stat__value">{plannedSets} Series</span>
                  </div>
                  <div className="b-stat">
                    <span className="b-stat__icon" aria-hidden>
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
                    <span className="b-stat__value">
                      {estLabel} Duración est.
                    </span>
                  </div>
                </div>

                {showPrimaryCta ? (
                  <button
                    type="button"
                    className="b-cta"
                    disabled={
                      starting ||
                      (!(
                        activeSession ||
                        completedTodayForSelected ||
                        (todayDone && isTodaySelected)
                      ) &&
                        (selectedDay?.exercises.length ?? 0) === 0)
                    }
                    onClick={handlePrimaryCta}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="currentColor"
                      aria-hidden
                    >
                      <path d="M8 5.5v13l11-6.5L8 5.5Z" />
                    </svg>
                    {ctaLabel}
                  </button>
                ) : null}

                <CinematicHoyExtras
                  days={days}
                  todayWeekday={todayWeekday}
                  todayDone={todayDone}
                  hasActiveSession={Boolean(activeSession)}
                  refreshKey={
                    goalRefresh +
                    (completedToday ? 1 : 0) +
                    (todayDone ? 10 : 0)
                  }
                  onSelectDay={(weekday) => {
                    const day = days.find((d) => d.weekday === weekday)
                    if (day && recoveryDay && day.id !== recoveryDay.id) {
                      handleClearRecovery()
                    }
                    setSelectedWeekday(weekday)
                    setWeekExpanded(weekday)
                    setFocusDeck('semana')
                  }}
                  onOpenMeta={() => setFocusDeck('meta')}
                />
              </section>
            ) : null}

            {!cinematic ? (
              <FocusPosterHero
                key={posterEnterKey}
                progressPct={progressPct}
                weekday={isRecoveryMode ? recoveryDay!.weekday : todayWeekday}
                dateLabel={
                  isRecoveryMode ? selectedDateLabel : todayDateLabel
                }
                kicker={isRecoveryMode ? 'Arena · Recuperar' : 'Arena · Hoy'}
                dayLabel={selectedDay?.label ?? 'Sin día'}
                muscles={selectedDay?.muscleGroups ?? []}
              />
            ) : null}

            <div className="focus-desktop-hoy-side">
            <div className="focus-section-pad b-home-focus-only">
              <FocusGymHeatmap
                refreshKey={
                  goalRefresh * 10 +
                  posterEnterKey +
                  (completedTodayForSelected ? 1000 : 0) +
                  (completedToday ? 1 : 0)
                }
              />
            </div>

            <div className="focus-section-pad b-home-focus-only">
              <WeeklySummaryHomeCard
                refreshKey={
                  goalRefresh +
                  (completedToday ? 1 : 0) +
                  (completedTodayForSelected ? 10 : 0)
                }
              />
            </div>

            <div
              className={[
                'focus-section-pad',
                cinematic ? 'b-home-secondary' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <DisplayNamePrompt />
            </div>

            <div
              className={[
                'focus-section-pad',
                cinematic ? 'b-home-secondary' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <BackupReminderCard />
            </div>

            <div
              className={[
                'focus-section-pad',
                cinematic ? 'b-home-focus-only' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <WeeklySummaryBanner />
            </div>

            <div className="focus-section-pad">{recoveryBanner}</div>

            {selectedDay && routine && isTodaySelected ? (
              <div className="focus-section-pad">
                <RestDayToggle
                  day={selectedDay}
                  routineId={routine.id}
                  compact
                  disabled={todayDone}
                  disabledReason={
                    todayDone
                      ? 'Ya entrenaste hoy: no puedes marcarlo como descanso.'
                      : undefined
                  }
                  onChange={handleDayUpdated}
                />
              </div>
            ) : null}

            <section
              className={[
                'focus-runway',
                cinematic ? 'b-runway' : '',
                isRestDay && !sessionForSelected && !completedTodayForSelected
                  ? 'b-runway--rest'
                  : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <p className="focus-runway__label">Pista de ejercicios</p>
              {isRestDay && !sessionForSelected && !completedTodayForSelected ? (
                <div className="focus-runway__empty b-runway-rest">
                  <span className="b-runway-rest__icon" aria-hidden>
                    {cinematic ? (
                      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none">
                        <circle
                          cx="8"
                          cy="7.2"
                          r="2"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                        <path
                          d="M4 18.2V12A2.2 2.2 0 0 1 6.2 9.8H20v8.4"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M4 14.2h16M4 18.2h16"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                      </svg>
                    ) : (
                      '😴'
                    )}
                  </span>
                  <p className="b-runway-rest__title">Día de descanso</p>
                  <p className="b-runway-rest__sub">
                    {isTodaySelected
                      ? `Hoy (${todayDateLabel}) no toca gym. Descansa y vuelve fuerte el próximo entreno.`
                      : `${selectedDateLabel} está marcado como descanso.`}
                  </p>
                </div>
              ) : displayExercises.length > 0 ? (
                <ol className="focus-runway__list">
                  {[...displayExercises]
                    .sort((a, b) => a.order - b.order)
                    .map((ex, index) => {
                      const status =
                        'status' in ex ? ex.status : ('pending' as const)
                      return (
                        <li key={ex.id} className="focus-runway__item">
                          <span className="focus-runway__num">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="focus-runway__name">{ex.name}</span>
                          <span className="focus-runway__mark" aria-hidden>
                            {status === 'completed'
                              ? '●'
                              : status === 'skipped'
                                ? '✕'
                              : status === 'in_progress'
                                ? '◐'
                                : '○'}
                          </span>
                        </li>
                      )
                    })}
                </ol>
              ) : (
                <p className="focus-runway__empty">
                  Sin ejercicios.{' '}
                  {selectedDay ? (
                    <Link to={`/rutinas/${selectedDay.id}`}>Agregar</Link>
                  ) : null}
                </p>
              )}

              <div className="focus-runway__actions space-y-3">
                {activeSession && !sessionForSelected ? (
                  <p className="rounded-2xl bg-brand-soft px-3 py-3 text-sm text-ink">
                    Tienes un entrenamiento en curso ({activeSession.dayLabel}) del{' '}
                    {formatLongDateEs(activeSession.date)}.
                  </p>
                ) : null}
                {sessionActions}
              </div>
            </section>
            </div>
          </>
        ) : null}

        {focusDeck === 'semana' ? (
          cinematic ? (
            <CinematicSemana
              days={days}
              todayWeekday={todayWeekday}
              expanded={weekExpanded}
              recoveringId={recoveryDay?.id ?? null}
              activeDayId={activeSession?.routineDayId ?? null}
              activeProgressPct={activeProgressPct}
              todayDone={todayDone}
              artSrc={semanaArt.src}
              artPosition={semanaArt.objectPosition}
              refreshKey={
                goalRefresh +
                (completedToday ? 1 : 0) +
                (activeSession ? 10 : 0)
              }
              todayChipRef={todayChipRef}
              onToggleDay={handleToggleWeekDay}
              panel={weekPanel}
            />
          ) : (
          <section className="focus-week-ladder">
            <header className="focus-week-ladder__head">
              <p className="focus-home-kicker">Mapa semanal</p>
              <h2 className="focus-week-ladder__title">
                {isRecoveryMode
                  ? `Recuperando ${selectedDateLabel}`
                  : 'Tu semana en escalera'}
              </h2>
              <p className="focus-page-sub">
                Toca un día para abrirlo. Puedes entrenar el de hoy o recuperar un
                día que te faltó esta semana.
              </p>
            </header>

            <ul className="focus-week-ladder__list">
              {days.map((day, index) => {
                const open = weekExpanded === day.weekday
                const isToday = day.weekday === todayWeekday
                const rest = Boolean(day.isRestDay)
                const recovering = recoveryDay?.id === day.id
                const short = weekdayLabel(day.weekday).slice(0, 3).toUpperCase()
                const dayIso = isoForWeekdayThisWeek(day.weekday)
                return (
                  <li
                    key={day.id}
                    className={[
                      'focus-week-ladder__row',
                      open ? 'focus-week-ladder__row--open' : '',
                      isToday ? 'focus-week-ladder__row--today' : '',
                      rest ? 'focus-week-ladder__row--rest' : '',
                    ].join(' ')}
                  >
                    <button
                      type="button"
                      className="focus-week-ladder__hit"
                      ref={isToday ? todayChipRef : undefined}
                      aria-expanded={open}
                      onClick={() => handleToggleWeekDay(day)}
                    >
                      <span className="focus-week-ladder__index" aria-hidden>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="focus-week-ladder__day">{short}</span>
                      <span className="focus-week-ladder__body">
                        <span className="focus-week-ladder__name">
                          {rest ? 'Descanso' : day.label}
                        </span>
                        <span className="focus-week-ladder__meta">
                          {formatShortDateEs(dayIso)}
                          {rest
                            ? ' · Sin gym'
                            : day.muscleGroups.length
                              ? ` · ${day.muscleGroups.join(' · ')}`
                              : ` · ${day.exercises.length} ejercicios`}
                        </span>
                      </span>
                      <span className="focus-week-ladder__flags">
                        {isToday ? <span className="focus-week-ladder__pill">Hoy</span> : null}
                        {recovering ? (
                          <span className="focus-week-ladder__pill focus-week-ladder__pill--alt">
                            Recup.
                          </span>
                        ) : null}
                        <span className="focus-week-ladder__chev" aria-hidden>
                          {open ? '▾' : '▸'}
                        </span>
                      </span>
                    </button>

                    {open ? (
                      <div className="focus-week-ladder__panel space-y-3">
                        {weekPanel}
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </section>
          )
        ) : null}

        {focusDeck === 'meta' ? (
          cinematic ? (
            <CinematicMeta
              artSrc={metaArt.src}
              artPosition={metaArt.objectPosition}
              refreshKey={goalRefresh}
              recoveryDayId={recoveryDay?.id ?? null}
              onSelectRecoveryDay={(day, date) => {
                handleSelectRecoveryDay(day, date)
                setWeekExpanded(day.weekday)
                setFocusDeck('semana')
              }}
              onClearRecovery={handleClearRecovery}
            />
          ) : (
          <section className="focus-meta-deck">
            <header className="focus-meta-deck__hero">
              <p className="focus-home-kicker">Vault</p>
              <h2 className="focus-meta-deck__title">La racha</h2>
              <p className="focus-page-sub">
                Un solo número. Un premio. Sin ruido.
              </p>
            </header>
            <ConstancyGoalCard
              recoveryDayId={recoveryDay?.id ?? null}
              onSelectRecoveryDay={(day, date) => {
                handleSelectRecoveryDay(day, date)
                setWeekExpanded(day.weekday)
                setFocusDeck('semana')
              }}
              onClearRecovery={handleClearRecovery}
              refreshKey={goalRefresh}
            />
          </section>
          )
        ) : null}
      </div>
      {cinematic && lookOpen ? (
        <CinematicLookSheet onClose={() => setLookOpen(false)} />
      ) : null}
      </>
    )
}
