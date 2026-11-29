import type { TreadmillSession } from '../types'

export function formatTreadmillDuration(
  minutes: number,
  seconds: number,
): string {
  const m = Math.max(0, Math.floor(minutes))
  const s = Math.max(0, Math.floor(seconds))
  if (s === 0) return `${m} min`
  return `${m} min ${s} s`
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, '0')}`
}

/** Distancia en km a partir de mph y segundos. */
export function distanceKmFromMph(speedMph: number, totalSeconds: number): number {
  const hours = Math.max(0, totalSeconds) / 3600
  return speedMph * hours * 1.60934
}

/** Estimación simple de kcal (sin peso corporal). */
export function estimateTreadmillCalories(
  speedMph: number,
  inclinePercent: number,
  totalSeconds: number,
): number {
  const minutes = Math.max(0, totalSeconds) / 60
  const factor = 1 + Math.max(0, inclinePercent) / 50
  return Math.max(0, Math.round(speedMph * minutes * 1.15 * factor))
}

export function formatTreadmillSummary(session: TreadmillSession): string {
  const parts = [
    `${session.speedMph} mph`,
    `${session.inclinePercent}% incl.`,
    formatTreadmillDuration(session.durationMinutes, session.durationSeconds),
    `${session.calories} kcal`,
  ]
  return parts.join(' · ')
}

/** Fecha + hora del registro (para distinguir varios el mismo día). */
export function formatTreadmillWhen(session: TreadmillSession): string {
  const date = new Date(session.date + 'T12:00:00').toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  })
  const time = new Date(session.createdAt).toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${date} · ${time}`
}
