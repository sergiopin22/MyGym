import { useEffect, useMemo, useState } from 'react'
import {
  getActiveConstancyGoal,
  getGymHeatmapData,
} from '../../db/repository'
import type { ConstancyGoal, RoutineDay, Weekday } from '../../types'
import { isoForWeekdayThisWeek, todayISODate, weekdayLabel } from '../../utils/id'
import { cinematicWeekProgress } from './cinematicWeek'

interface CinematicHoyExtrasProps {
  days: RoutineDay[]
  todayWeekday: Weekday
  todayDone: boolean
  hasActiveSession: boolean
  refreshKey?: number
  onSelectDay: (weekday: Weekday) => void
  onOpenMeta: () => void
}

export function CinematicHoyExtras({
  days,
  todayWeekday,
  todayDone,
  hasActiveSession,
  refreshKey = 0,
  onSelectDay,
  onOpenMeta,
}: CinematicHoyExtrasProps) {
  const [goal, setGoal] = useState<ConstancyGoal | null>(null)
  const [doneDates, setDoneDates] = useState<Set<string>>(new Set())

  useEffect(() => {
    let alive = true
    void Promise.all([
      getActiveConstancyGoal(),
      getGymHeatmapData({ weekCount: 2 }),
    ])
      .then(([active, heat]) => {
        if (!alive) return
        setGoal(active ?? null)
        const next = new Set<string>()
        for (const week of heat.weeks) {
          for (const cell of week) {
            if (cell.done) next.add(cell.date)
          }
        }
        setDoneDates(next)
      })
      .catch(() => {
        if (!alive) return
        setGoal(null)
        setDoneDates(new Set())
      })
    return () => {
      alive = false
    }
  }, [refreshKey])

  const ordered = useMemo(() => {
    const order = [1, 2, 3, 4, 5, 6, 0] as Weekday[]
    return order
      .map((w) => days.find((d) => d.weekday === w))
      .filter(Boolean) as RoutineDay[]
  }, [days])

  const countedDates = useMemo(() => {
    const next = new Set(doneDates)
    if (todayDone) next.add(todayISODate())
    return next
  }, [doneDates, todayDone])
  const { weekDone, weekTarget } = cinematicWeekProgress(ordered, countedDates)

  const pct =
    goal && goal.targetCount > 0
      ? Math.min(100, Math.round((goal.currentCount / goal.targetCount) * 100))
      : 0

  return (
    <div className="b-hoy-extras">
      <button type="button" className="b-constancy" onClick={onOpenMeta}>
        <span className="b-constancy__flame" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor">
            <path d="M12 2s4 3.2 4 7.2c0 2.4-1.4 3.8-2.6 4.8.8-.2 1.6-.8 2.1-1.7.3 2.6-1.5 5.2-5.5 7.7-4-2.5-5.8-5.1-5.5-7.7.5.9 1.3 1.5 2.1 1.7C5.4 13 4 11.6 4 9.2 4 5.2 8 2 12 2Z" />
          </svg>
        </span>
        <span className="b-constancy__copy">
          <span className="b-constancy__label">Constancia</span>
          <span className="b-constancy__value">
            {goal
              ? `${goal.currentCount} / ${goal.targetCount} días`
              : 'Sin meta activa'}
          </span>
        </span>
        <span className="b-constancy__meter">
          <span className="b-constancy__pct">{goal ? `${pct}%` : '—'}</span>
          <span className="b-constancy__bar" aria-hidden>
            <span style={{ width: `${pct}%` }} />
          </span>
        </span>
      </button>

      <section className="b-week-strip" aria-label="Tu semana">
        <header className="b-week-strip__head">
          <p>Tu semana</p>
          <span>
            {weekDone} / {weekTarget} entrenos
          </span>
        </header>
        <ul className="b-week-strip__days">
          {ordered.map((day) => {
            const iso = isoForWeekdayThisWeek(day.weekday)
            const isToday = day.weekday === todayWeekday
            const done = countedDates.has(iso)
            const rest = Boolean(day.isRestDay)
            const play =
              isToday && !rest && !done && (hasActiveSession || !todayDone)
            const short = weekdayLabel(day.weekday).slice(0, 3)
            return (
              <li key={day.id}>
                <button
                  type="button"
                  className={[
                    'b-week-strip__day',
                    isToday ? 'b-week-strip__day--today' : '',
                    done ? 'b-week-strip__day--done' : '',
                    rest ? 'b-week-strip__day--rest' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onSelectDay(day.weekday)}
                  aria-label={`${weekdayLabel(day.weekday)}${done ? ', hecho' : ''}`}
                >
                  <span className="b-week-strip__dow">{short}</span>
                  <span className="b-week-strip__mark" aria-hidden>
                    {done ? '✓' : rest ? '—' : play ? '▶' : '—'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
