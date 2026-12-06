import { useEffect, useMemo, useState } from 'react'
import {
  canUseRecoveryThisWeek,
  getActiveConstancyGoal,
  getActiveRoutine,
  getGymHeatmapData,
  getLatestConstancyGoal,
  getPenanceStatus,
  getRecoverableMissedDays,
  type RecoverableMissedDay,
} from '../../db/repository'
import type { ConstancyGoal, RoutineDay, Weekday } from '../../types'
import { formatShortDateEs, todayISODate, weekdayLabel } from '../../utils/id'
import { cinematicWeekProgress } from './cinematicWeek'
import { ConstancyGoalCard } from './ConstancyGoalCard'

interface CinematicMetaProps {
  artSrc: string
  artPosition?: string
  refreshKey?: number
  recoveryDayId?: string | null
  onSelectRecoveryDay?: (day: RoutineDay, date: string) => void
  onClearRecovery?: () => void
}

const MILESTONE_LABELS = ['Constancia', 'Disciplina', 'Enfoque', 'Meta'] as const

function milestonesFor(target: number) {
  if (target <= 0) {
    return MILESTONE_LABELS.map((label, i) => ({
      days: [7, 14, 21, 30][i]!,
      label,
    }))
  }
  if (target === 30) {
    return [7, 14, 21, 30].map((days, i) => ({
      days,
      label: MILESTONE_LABELS[i]!,
    }))
  }
  const steps = [
    Math.max(1, Math.round(target * 0.25)),
    Math.max(1, Math.round(target * 0.5)),
    Math.max(1, Math.round(target * 0.75)),
    target,
  ]
  // Evita duplicados si la meta es corta
  const uniq: number[] = []
  for (const n of steps) {
    if (!uniq.includes(n)) uniq.push(n)
  }
  while (uniq.length < 4) uniq.push(target)
  return uniq.slice(0, 4).map((days, i) => ({
    days,
    label: MILESTONE_LABELS[i]!,
  }))
}

function CircumferenceRing({
  pct,
  size = 112,
  stroke = 8,
}: {
  pct: number
  size?: number
  stroke?: number
}) {
  const r = 42
  const c = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(100, pct))
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke="rgba(50, 168, 255, 0.18)"
        strokeWidth={stroke}
      />
      {clamped > 0 ? (
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="url(#b-meta-ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * c} ${c}`}
          transform="rotate(-90 50 50)"
          style={{
            filter: 'drop-shadow(0 0 8px rgba(var(--b-glow), 0.55))',
            transition: 'stroke-dasharray 1s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      ) : null}
      <defs>
        <linearGradient id="b-meta-ring" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--b-blue-light)" />
          <stop offset="55%" stopColor="var(--color-brand)" />
          <stop offset="100%" stopColor="var(--b-blue-deep)" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function CinematicMeta({
  artSrc,
  artPosition = '50% 12%',
  refreshKey = 0,
  recoveryDayId,
  onSelectRecoveryDay,
  onClearRecovery,
}: CinematicMetaProps) {
  const [goal, setGoal] = useState<ConstancyGoal | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [missedDays, setMissedDays] = useState<RecoverableMissedDay[]>([])
  const [canRecover, setCanRecover] = useState(false)
  const [weekDone, setWeekDone] = useState(0)
  const [weekTarget, setWeekTarget] = useState(0)
  const [dialPct, setDialPct] = useState(0)
  const [dialCount, setDialCount] = useState(0)
  const [penance, setPenance] = useState<{
    owed: boolean
    netMisses: number
    missedLabels: string[]
    penanceLabel: string
    acknowledged: boolean
  } | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    void Promise.all([
      getActiveConstancyGoal(),
      getLatestConstancyGoal(),
      getRecoverableMissedDays(),
      canUseRecoveryThisWeek(),
      getPenanceStatus(),
      getGymHeatmapData({ weekCount: 8 }),
    ])
      .then(async ([active, latest, missed, ok, pen, heat]) => {
        if (!alive) return
        setGoal(active ?? latest ?? null)
        setMissedDays(missed)
        setCanRecover(ok)
        setPenance(pen)
        const routine = await getActiveRoutine()
        if (!alive) return
        const order = [1, 2, 3, 4, 5, 6, 0] as Weekday[]
        const ordered = order
          .map((weekday) => routine?.days.find((day) => day.weekday === weekday))
          .filter((day): day is RoutineDay => Boolean(day))
        const dates = new Set<string>()
        for (const week of heat.weeks) {
          for (const cell of week) {
            if (cell.done) dates.add(cell.date)
          }
        }
        if (heat.doneToday) dates.add(todayISODate())
        const progress = cinematicWeekProgress(ordered, dates)
        setWeekDone(progress.weekDone)
        setWeekTarget(progress.weekTarget)
      })
      .catch(() => {
        if (!alive) return
        setGoal(null)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [refreshKey, editing])

  const active = goal?.status === 'active' ? goal : null
  const justCompleted = goal?.status === 'completed' ? goal : null
  const progressPct = active
    ? Math.min(
        100,
        Math.round(
          (active.currentCount / Math.max(active.targetCount, 1)) * 100,
        ),
      )
    : 0

  const milestones = useMemo(
    () => milestonesFor(active?.targetCount ?? 30),
    [active?.targetCount],
  )

  const weeksOnGoal = active
    ? Math.max(
        1,
        Math.ceil(
          (Date.now() - active.createdAt) / (7 * 24 * 60 * 60 * 1000),
        ),
      )
    : 0

  useEffect(() => {
    if (loading || !active || editing) {
      setDialPct(0)
      setDialCount(0)
      return
    }
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setDialPct(progressPct)
      setDialCount(active.currentCount)
      return
    }
    setDialPct(0)
    setDialCount(0)
    let raf = 0
    let start = 0
    const duration = 1100
    const kick = window.requestAnimationFrame(() => setDialPct(progressPct))
    const tick = (now: number) => {
      if (!start) start = now
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      setDialCount(Math.round(eased * active.currentCount))
      if (t < 1) raf = window.requestAnimationFrame(tick)
      else setDialCount(active.currentCount)
    }
    raf = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(kick)
      window.cancelAnimationFrame(raf)
    }
  }, [
    loading,
    editing,
    active?.id,
    active?.currentCount,
    active?.targetCount,
    progressPct,
  ])

  if (editing) {
    return (
      <section className="b-meta">
        <header className="b-meta-edit-bar">
          <button
            type="button"
            className="b-meta-edit-bar__back"
            onClick={() => setEditing(false)}
          >
            ← Volver
          </button>
          <p>{active ? 'Actualizar meta' : 'Crear meta'}</p>
        </header>
        <ConstancyGoalCard
          recoveryDayId={recoveryDayId}
          onSelectRecoveryDay={onSelectRecoveryDay}
          onClearRecovery={onClearRecovery}
          refreshKey={refreshKey + 1}
          initialMode="create"
          keepProgress={Boolean(active)}
          onExitCreate={() => setEditing(false)}
        />
      </section>
    )
  }

  return (
    <section className="b-meta">
      <div className="b-meta-hero">
        <img
          key={artSrc}
          src={artSrc}
          alt=""
          className="b-meta-hero__art b-art-enter"
          style={{ objectPosition: artPosition }}
        />
        <div className="b-meta-hero__mask" aria-hidden />
        <div className="b-meta-hero__copy b-copy-enter">
          <p className="b-meta-hero__kicker">// Mi meta</p>
          <h2 className="b-meta-hero__title">
            Construye la versión más
            <span> fuerte.</span>
          </h2>
        </div>
      </div>

      {loading ? (
        <p className="b-meta-loading">Cargando meta de constancia…</p>
      ) : active ? (
        <>
          <article className="b-meta-card">
            <div className="b-meta-card__ring">
              <CircumferenceRing pct={dialPct} />
              <div className="b-meta-card__core">
                <span className="b-meta-card__flame" aria-hidden>
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                    <path d="M12 2s4 3.2 4 7.2c0 2.4-1.4 3.8-2.6 4.8.8-.2 1.6-.8 2.1-1.7.3 2.6-1.5 5.2-5.5 7.7-4-2.5-5.8-5.1-5.5-7.7.5.9 1.3 1.5 2.1 1.7C5.4 13 4 11.6 4 9.2 4 5.2 8 2 12 2Z" />
                  </svg>
                </span>
                <span className="b-meta-card__count">
                  {dialCount} / {active.targetCount}
                </span>
                <span className="b-meta-card__unit">días</span>
              </div>
            </div>
            <div className="b-meta-card__copy">
              <p className="b-meta-card__label">
                <span aria-hidden>
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                    <circle
                      cx="12"
                      cy="12"
                      r="7.5"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
                    <path
                      d="M12 4.5V7M12 17v2.5M4.5 12H7M17 12h2.5"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                Meta de constancia
              </p>
              <p className="b-meta-card__sub">
                Entrenar {active.targetCount} días
                {active.prizeLabel ? ` · premio: ${active.prizeLabel}` : ''}
              </p>
              <div className="b-meta-card__bar" aria-hidden>
                <span style={{ width: `${progressPct}%` }} />
              </div>
              <p className="b-meta-card__pct">{progressPct}% completado</p>
            </div>
          </article>

          <section className="b-meta-hitos" aria-label="Hitos del mes">
            <header className="b-meta-hitos__head">
              <span aria-hidden>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M5 4.5h9.2l.8 1.4H19v3.2l-1.2.8 1.2.8V16h-4l-.8-1.4H7.5V21H5V4.5Z" />
                </svg>
              </span>
              <h3>Hitos del mes</h3>
            </header>
            <ul className="b-meta-hitos__list">
              {milestones.map((m) => {
                const reached = active.currentCount >= m.days
                return (
                  <li
                    key={`${m.days}-${m.label}`}
                    className={[
                      'b-meta-hito',
                      reached ? 'b-meta-hito--on' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span className="b-meta-hito__icon" aria-hidden>
                      {reached ? (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            stroke="currentColor"
                            strokeWidth="1.7"
                          />
                          <path
                            d="M8 12.2 10.6 14.8 16 9.4"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            stroke="currentColor"
                            strokeWidth="1.7"
                          />
                        </svg>
                      )}
                    </span>
                    <span className="b-meta-hito__days">{m.days} días</span>
                    <span className="b-meta-hito__label">{m.label}</span>
                  </li>
                )
              })}
            </ul>
          </section>

          <div className="b-meta-stats">
            <div className="b-meta-stat">
              <span className="b-meta-stat__icon" aria-hidden>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <path
                    d="M6 9v6M8 8v8M16 8v8M18 9v6M8 12h8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="b-meta-stat__value">{active.currentCount}</span>
              <span className="b-meta-stat__label">Entrenos</span>
            </div>
            <div className="b-meta-stat">
              <span className="b-meta-stat__icon" aria-hidden>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <path
                    d="M4 18V9l5 3 5-5 6 7"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="b-meta-stat__value">{weeksOnGoal}</span>
              <span className="b-meta-stat__label">Semanas</span>
            </div>
            <div className="b-meta-stat">
              <span className="b-meta-stat__icon" aria-hidden>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <path
                    d="M4 16 9.5 10.5 13 14l7-8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="b-meta-stat__value b-meta-stat__value--accent">
                +{progressPct}%
              </span>
              <span className="b-meta-stat__label">Progreso</span>
            </div>
          </div>

          {penance?.owed && !penance.acknowledged ? (
            <div className="b-meta-alert">
              <p>Penitencia activa</p>
              <span>
                Fallaste {penance.netMisses} día(s)
                {penance.missedLabels.length
                  ? ` (${penance.missedLabels.join(', ')})`
                  : ''}
                . Tocó: {penance.penanceLabel}
              </span>
            </div>
          ) : null}

          {canRecover && missedDays.length > 0 ? (
            <div className="b-meta-recover">
              <p className="b-meta-recover__title">Recuperar un fallo</p>
              <div className="b-meta-recover__chips">
                {missedDays.map((item) => {
                  const selected = recoveryDayId === item.day.id
                  return (
                    <button
                      key={item.day.id}
                      type="button"
                      className={[
                        'b-meta-recover__chip',
                        selected ? 'b-meta-recover__chip--on' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() =>
                        selected
                          ? onClearRecovery?.()
                          : onSelectRecoveryDay?.(item.day, item.date)
                      }
                    >
                      {weekdayLabel(item.day.weekday)} ·{' '}
                      {formatShortDateEs(item.date)}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          <p className="b-meta-week-hint">
            Esta semana: {weekDone} / {weekTarget} entrenos planificados
          </p>
        </>
      ) : justCompleted ? (
        <article className="b-meta-empty">
          <p className="b-meta-empty__title">Meta cumplida</p>
          <p>Premio: {justCompleted.prizeLabel}. ¡A disfrutarlo!</p>
        </article>
      ) : (
        <article className="b-meta-empty">
          <p className="b-meta-empty__title">Aún no hay meta</p>
          <p>Crea una meta de constancia. Sin XP ni niveles: solo disciplina.</p>
        </article>
      )}

      <button
        type="button"
        className="b-meta-cta"
        onClick={() => setEditing(true)}
      >
        <span className="b-meta-cta__icon" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <circle
              cx="12"
              cy="12"
              r="7.5"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            <path
              d="M12 4.5V7M12 17v2.5M4.5 12H7M17 12h2.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="b-meta-cta__label">
          {active ? 'Actualizar meta' : 'Crear meta'}
        </span>
        <span className="b-meta-cta__chev" aria-hidden>
          ›
        </span>
      </button>
    </section>
  )
}
