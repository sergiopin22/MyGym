import type {
  ExerciseLog,
  ExerciseStatus,
  LastExercisePerformance,
  Routine,
  RoutineDay,
  RoutineExercise,
  SessionSummary,
  SetLog,
  Weekday,
  WorkoutSession,
} from '../types'
import { parseISODate, todayISODate } from './id'
import { supportsStrapsTracking } from './straps'

const DEFAULT_IMAGE = '/exercises/default.svg'

/** Serie real: cuenta para PR, gráfica y “última vez”. */
export function isWorkingSet(set: Pick<SetLog, 'completed' | 'weight' | 'reps'>): boolean {
  return (
    Boolean(set.completed) &&
    set.weight != null &&
    set.weight > 0 &&
    set.reps != null &&
    set.reps > 0
  )
}

export function hasWorkingSets(exercise: Pick<ExerciseLog, 'sets'>): boolean {
  return exercise.sets.some(isWorkingSet)
}

/**
 * Un entreno abierto de otro día no se “continúa” al día siguiente.
 * 12 h cubre cruzar medianoche en el gym; más que eso es un leftover.
 */
export const STALE_IN_PROGRESS_AFTER_MS = 12 * 60 * 60 * 1000

type SessionActivity = Pick<
  WorkoutSession,
  'status' | 'date' | 'startedAt' | 'exercises'
>

function activityStamps(session: Pick<WorkoutSession, 'exercises'>): number[] {
  const stamps: number[] = []
  for (const ex of session.exercises) {
    if (ex.completedAt != null) stamps.push(ex.completedAt)
    for (const set of ex.sets) {
      if (set.completedAt != null) stamps.push(set.completedAt)
    }
  }
  return stamps
}

export function lastWorkoutActivityAt(
  session: Pick<WorkoutSession, 'startedAt' | 'exercises'>,
): number {
  let last = session.startedAt
  for (const stamp of activityStamps(session)) {
    if (stamp > last) last = stamp
  }
  return last
}

/** Sesión en curso de un día anterior, sin actividad reciente: no se continúa. */
export function isStaleInProgressSession(
  session: SessionActivity,
  now = Date.now(),
  today = todayISODate(),
): boolean {
  if (session.status !== 'in_progress') return false
  if (session.date === today) return false
  if (!session.exercises.some(hasWorkingSets)) return true
  return now - lastWorkoutActivityAt(session) >= STALE_IN_PROGRESS_AFTER_MS
}

/**
 * Fecha y duración al guardar. Si el entreno se quedó abierto varios días,
 * se registra como hoy y el reloj parte de la primera serie de hoy
 * (evita “9 de octubre” y “184 h”).
 */
export function resolveCompletedSessionTiming(
  session: Pick<WorkoutSession, 'date' | 'startedAt' | 'exercises'>,
  finishedAt = Date.now(),
): { date: string; durationMs: number } {
  const elapsed = finishedAt - session.startedAt
  if (elapsed >= 0 && elapsed <= STALE_IN_PROGRESS_AFTER_MS) {
    return { date: session.date, durationMs: elapsed }
  }

  const today = todayISODate()
  const startOfToday = parseISODate(today).getTime()
  let firstToday: number | undefined
  for (const stamp of activityStamps(session)) {
    if (stamp >= startOfToday && (firstToday == null || stamp < firstToday)) {
      firstToday = stamp
    }
  }
  const started = firstToday ?? finishedAt
  return {
    date: today,
    durationMs: Math.max(0, finishedAt - started),
  }
}

export function computeExerciseStatus(
  sets: SetLog[],
  previous?: ExerciseStatus,
): ExerciseStatus {
  const completedCount = sets.filter((s) => s.completed).length
  if (completedCount === 0) {
    return previous === 'skipped' ? 'skipped' : 'pending'
  }
  if (completedCount >= sets.length) return 'completed'
  return 'in_progress'
}

export function markExerciseSkipped(exercise: ExerciseLog): ExerciseLog {
  return {
    ...exercise,
    status: 'skipped',
    completedAt: undefined,
  }
}

export function unmarkExerciseSkipped(exercise: ExerciseLog): ExerciseLog {
  const status = computeExerciseStatus(exercise.sets)
  return {
    ...exercise,
    status,
    completedAt:
      status === 'completed' ? exercise.completedAt ?? Date.now() : undefined,
  }
}

/** Ejercicios sin ninguna serie hecha → omitidos. Los que ya tienen series quedan como están. */
export function skipUnstartedExercises(exercises: ExerciseLog[]): ExerciseLog[] {
  return exercises.map((ex) => {
    if (ex.status === 'skipped') return ex
    if (ex.sets.some((s) => s.completed)) return ex
    return markExerciseSkipped(ex)
  })
}

export function emptySets(
  targetSets: number,
  createId: () => string,
  options?: { withStraps?: boolean },
): SetLog[] {
  const withStraps = options?.withStraps || undefined
  return Array.from({ length: targetSets }, (_, i) => ({
    id: createId(),
    setNumber: i + 1,
    weight: null,
    reps: null,
    rir: null,
    completed: false,
    withStraps,
  }))
}

export function getIncompleteWorkoutParts(session: WorkoutSession): {
  incompleteExercises: number
  incompleteSets: number
  details: string[]
} {
  const details: string[] = []
  let incompleteSets = 0

  for (const ex of [...session.exercises].sort((a, b) => a.order - b.order)) {
    if (ex.status === 'skipped') continue
    const pending = ex.sets.filter((s) => !s.completed).length
    if (pending === 0) continue
    incompleteSets += pending
    details.push(
      `${ex.name}: ${pending} serie${pending === 1 ? '' : 's'} sin completar`,
    )
  }

  return {
    incompleteExercises: details.length,
    incompleteSets,
    details,
  }
}

/** Bloquea finalizar: ejercicios que no se hicieron ni se omitieron. */
export function getUnstartedWorkoutParts(session: WorkoutSession): {
  unstartedExercises: number
  names: string[]
} {
  const names: string[] = []

  for (const ex of [...session.exercises].sort((a, b) => a.order - b.order)) {
    if (ex.status === 'skipped') continue
    if (ex.sets.some((s) => s.completed)) continue
    names.push(ex.name)
  }

  return {
    unstartedExercises: names.length,
    names,
  }
}

/** Falta registrar series (pendiente o a medias). No cuenta omitidos ni completados. */
export function isUnresolvedExercise(
  exercise: Pick<ExerciseLog, 'status' | 'sets'>,
): boolean {
  if (exercise.status === 'completed' || exercise.status === 'skipped') return false
  return exercise.sets.some((s) => !s.completed)
}

export function getUnresolvedExercises(
  exercises: ExerciseLog[],
): ExerciseLog[] {
  return [...exercises]
    .sort((a, b) => a.order - b.order)
    .filter(isUnresolvedExercise)
}

export function buildExerciseLogFromRoutine(
  exercise: RoutineExercise,
  createId: () => string,
  muscleGroups: string[] = [],
): ExerciseLog {
  const plannedName = exercise.name
  const defaultStraps = supportsStrapsTracking(plannedName, muscleGroups)
  return {
    id: createId(),
    routineExerciseId: exercise.id,
    machineId: exercise.machineId,
    name: plannedName,
    plannedName,
    targetSets: exercise.targetSets,
    targetReps: { ...exercise.targetReps },
    targetRir: exercise.targetRir,
    imageUrl: exercise.imageUrl || DEFAULT_IMAGE,
    videoUrl: exercise.videoUrl,
    hasCustomImage: exercise.hasCustomImage,
    order: exercise.order,
    status: 'pending',
    sets: emptySets(exercise.targetSets, createId, {
      withStraps: defaultStraps,
    }),
  }
}

/** Compatibilidad con sesiones antiguas (sin plannedName). */
export function getPlannedExerciseName(exercise: {
  name: string
  plannedName?: string
}): string {
  return exercise.plannedName?.trim() || exercise.name
}

export function isUsingAlternative(exercise: {
  name: string
  plannedName?: string
  activeAlternativeId?: string
}): boolean {
  if (exercise.activeAlternativeId) return true
  const planned = getPlannedExerciseName(exercise)
  return planned !== exercise.name
}

export function getActiveGripName(exercise: {
  activeGripName?: string
}): string | undefined {
  const g = exercise.activeGripName?.trim()
  return g || undefined
}

export type { LastExercisePerformance, Routine, RoutineDay, RoutineExercise, SessionSummary, Weekday, WorkoutSession }
