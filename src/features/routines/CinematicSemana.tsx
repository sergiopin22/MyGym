import { useEffect, useMemo, useState, type ReactNode, type RefObject } from 'react'
import { getGymHeatmapData } from '../../db/repository'
import type { RoutineDay, Weekday } from '../../types'
import {
  formatShortDateEs,
  isoForWeekdayThisWeek,
  todayISODate,
  weekdayLabel,
} from '../../utils/id'

interface CinematicSemanaProps {
  days: RoutineDay[]
  todayWeekday: Weekday
  expanded: Weekday | null
  recoveringId?: string | null
  activeDayId?: string | null
  activeProgressPct: number
  todayDone: boolean
  artSrc: string
  artPosition?: string
  refreshKey?: number
  todayChipRef: RefObject<HTMLButtonElement | null>
  onToggleDay: (day: RoutineDay) => void
  panel: ReactNode
}

function CircumferenceRing({
  pct,
  size = 36,
}: {
  pct: number
  size?: number
}) {
  const r = 13
  const c = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(100, pct))
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden>
      <circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        stroke="rgba(50, 168, 255, 0.28)"
        strokeWidth="3.2"
      />
      <circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray={`${(clamped / 100) * c} ${c}`}
        transform="rotate(-90 18 18)"
      />
    </svg>
  )
}

function DayFlag({
  rest,
  done,
  isToday,
  recovering,
  inProgressPct,
}: {
  rest: boolean
  done: boolean
  isToday: boolean
  recovering: boolean
  inProgressPct: number | null
}) {
  if (done) {
    return (
      <span className="b-semana-flag b-semana-flag--check" aria-label="Hecho">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
          <path
            d="M5 12.5 9.5 17 19 7.5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    )
  }

  if (inProgressPct != null && inProgressPct > 0) {
    return (
      <span
        className="b-semana-flag b-semana-flag--ring"
        aria-label={`${inProgressPct}%`}
      >
        <CircumferenceRing pct={inProgressPct} size={34} />
        <span>{inProgressPct}%</span>
      </span>
    )
  }

  if (recovering) {
    return <span className="b-semana-flag b-semana-flag--pill">Recup.</span>
  }

  if (isToday) {
    return <span className="b-semana-flag b-semana-flag--hoy">Hoy</span>
  }

  if (rest) {
    return (
      <span className="b-semana-flag b-semana-flag--sleep" aria-label="Descanso">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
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
      </span>
    )
  }

  return (
    <span className="b-semana-flag b-semana-flag--zero" aria-label="0%">
      0%
    </span>
  )
}

export function CinematicSemana({
  days,
  todayWeekday,
  expanded,
  recoveringId,
  activeDayId,
  activeProgressPct,
  todayDone,
  artSrc,
  artPosition = '50% 12%',
  refreshKey = 0,
  todayChipRef,
  onToggleDay,
  panel,
}: CinematicSemanaProps) {
  const [doneDates, setDoneDates] = useState<Set<string>>(new Set())
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    let alive = true
    void getGymHeatmapData({ weekCount: 8 })
      .then((heat) => {
        if (!alive) return
        const next = new Set<string>()
        for (const week of heat.weeks) {
          for (const cell of week) {
            if (cell.done) next.add(cell.date)
          }
        }
        const today = todayISODate()
        if (todayDone) next.add(today)
        setDoneDates(next)
        setStreak(heat.streak)
      })
      .catch(() => {
        if (!alive) return
        setDoneDates(todayDone ? new Set([todayISODate()]) : new Set())
      })
    return () => {
      alive = false
    }
  }, [refreshKey, todayDone])

  const ordered = useMemo(() => {
    const order = [1, 2, 3, 4, 5, 6, 0] as Weekday[]
    return order
      .map((w) => days.find((d) => d.weekday === w))
      .filter(Boolean) as RoutineDay[]
  }, [days])

  const trainingDays = ordered.filter((d) => !d.isRestDay)
  const weekTarget = trainingDays.length
  const doneOnPlan = trainingDays.filter((d) =>
    doneDates.has(isoForWeekdayThisWeek(d.weekday)),
  ).length
  const recoveredOnRest = ordered.filter(
    (d) => d.isRestDay && doneDates.has(isoForWeekdayThisWeek(d.weekday)),
  ).length
  const weekDone =
    weekTarget > 0 ? Math.min(weekTarget, doneOnPlan + recoveredOnRest) : 0
  const weekPct =
    weekTarget > 0 ? Math.round((weekDone / weekTarget) * 100) : 0

  return (
    <section className="b-semana">
      <div className="b-semana-hero">
        <img
          key={artSrc}
          src={artSrc}
          alt=""
          className="b-semana-hero__art b-art-enter"
          style={{ objectPosition: artPosition }}
        />
        <div className="b-semana-hero__mask" aria-hidden />
        <div className="b-semana-hero__copy b-copy-enter">
          <p className="b-semana-hero__kicker">Mapa semanal</p>
          <h2 className="b-semana-hero__title">
            Tu semana en
            <span>Escalera</span>
          </h2>
          <p className="b-semana-hero__sub">
            Toca un día para abrirlo. Puedes entrenar el de hoy o recuperar un
            día que te faltó esta semana.
          </p>
        </div>
      </div>

      <div className="b-semana-stats">
        <div className="b-semana-stat">
          <span className="b-semana-stat__icon" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" fill="none">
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
          <span className="b-semana-stat__copy">
            <span className="b-semana-stat__value">
              {weekDone} / {weekTarget}
            </span>
            <span className="b-semana-stat__label">Entrenamientos</span>
          </span>
        </div>
        <div className="b-semana-stat">
          <span className="b-semana-stat__icon b-semana-stat__icon--ring" aria-hidden>
            <CircumferenceRing pct={weekPct} size={22} />
          </span>
          <span className="b-semana-stat__copy">
            <span className="b-semana-stat__value">{weekPct}%</span>
            <span className="b-semana-stat__label">Completado</span>
          </span>
        </div>
        <div className="b-semana-stat">
          <span className="b-semana-stat__icon" aria-hidden>
            <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" fill="currentColor">
              <path d="M12 2s4 3.2 4 7.2c0 2.4-1.4 3.8-2.6 4.8.8-.2 1.6-.8 2.1-1.7.3 2.6-1.5 5.2-5.5 7.7-4-2.5-5.8-5.1-5.5-7.7.5.9 1.3 1.5 2.1 1.7C5.4 13 4 11.6 4 9.2 4 5.2 8 2 12 2Z" />
            </svg>
          </span>
          <span className="b-semana-stat__copy">
            <span className="b-semana-stat__value">{streak}</span>
            <span className="b-semana-stat__label">Días de racha</span>
          </span>
        </div>
      </div>

      <ol className="b-semana-list">
        {ordered.map((day, index) => {
          const iso = isoForWeekdayThisWeek(day.weekday)
          const isToday = day.weekday === todayWeekday
          const rest = Boolean(day.isRestDay)
          const done = doneDates.has(iso)
          const recovering = recoveringId === day.id
          const open = expanded === day.weekday
          const short = weekdayLabel(day.weekday).slice(0, 3).toUpperCase()
          const title = rest
            ? 'Descanso'
            : day.muscleGroups.length
              ? day.muscleGroups.join(' · ')
              : day.label
          const meta = rest
            ? `${formatShortDateEs(iso)} · Sin gym`
            : `${formatShortDateEs(iso)} · ${day.exercises.length} ejercicio${
                day.exercises.length === 1 ? '' : 's'
              }`
          const inProgressPct =
            activeDayId === day.id && !done ? activeProgressPct : null

          return (
            <li
              key={day.id}
              className={[
                'b-semana-row',
                isToday ? 'b-semana-row--today' : '',
                open ? 'b-semana-row--open' : '',
                rest ? 'b-semana-row--rest' : '',
                done ? 'b-semana-row--done' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <button
                type="button"
                className="b-semana-row__hit"
                ref={isToday ? todayChipRef : undefined}
                aria-expanded={open}
                onClick={() => onToggleDay(day)}
              >
                <span className="b-semana-row__index">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="b-semana-row__dow">{short}</span>
                <span className="b-semana-row__copy">
                  <span className="b-semana-row__name">{title}</span>
                  <span className="b-semana-row__meta">{meta}</span>
                </span>
                <DayFlag
                  rest={rest}
                  done={done}
                  isToday={isToday}
                  recovering={recovering}
                  inProgressPct={inProgressPct}
                />
                <span className="b-semana-row__chev" aria-hidden>
                  ›
                </span>
              </button>
              {open ? <div className="b-semana-row__panel">{panel}</div> : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
