import type { RoutineDay } from '../../types'
import { isoForWeekdayThisWeek } from '../../utils/id'

/** Misma cuenta en Hoy y en Semana: plan + un descanso recuperado, sin pasar el total. */
export function cinematicWeekProgress(
  ordered: RoutineDay[],
  doneDates: Set<string>,
) {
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
  return { weekTarget, weekDone, weekPct }
}
