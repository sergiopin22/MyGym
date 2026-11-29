import { useEffect, useState } from 'react'

interface PendingItem {
  id: string
  name: string
}

interface WorkoutPendingJumpProps {
  pendingCount: number
  onJump: () => void
  direction: 'up' | 'down'
}

/** Flecha flotante: salta al siguiente ejercicio sin terminar. */
export function WorkoutPendingJump({
  pendingCount,
  onJump,
  direction,
}: WorkoutPendingJumpProps) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    setVisible(pendingCount > 0)
  }, [pendingCount])

  if (!visible || pendingCount <= 0) return null

  const label =
    pendingCount === 1
      ? 'Ir al ejercicio que falta'
      : `Ir a un ejercicio pendiente (${pendingCount})`

  return (
    <button
      type="button"
      className="workout-pending-fab"
      aria-label={label}
      onClick={onJump}
    >
      <span className="workout-pending-fab__arrow" aria-hidden>
        {direction === 'up' ? '↑' : '↓'}
      </span>
      <span className="workout-pending-fab__count">{pendingCount}</span>
    </button>
  )
}

interface WorkoutPendingRailProps {
  items: PendingItem[]
  onSelect: (id: string) => void
}

/** Chips con nombres cuando hay pocos pendientes (≤4). */
export function WorkoutPendingRail({ items, onSelect }: WorkoutPendingRailProps) {
  if (items.length === 0 || items.length > 4) return null

  return (
    <div className="workout-pending-rail" aria-label="Ejercicios pendientes">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className="workout-pending-rail__chip"
          onClick={() => onSelect(item.id)}
          title={item.name}
        >
          {shortPendingName(item.name)}
        </button>
      ))}
    </div>
  )
}

interface WorkoutPendingSheetProps {
  open: boolean
  items: PendingItem[]
  onSelect: (id: string) => void
  onClose: () => void
}

/** Lista al tocar “Faltan N”: nombres y salto directo. */
export function WorkoutPendingSheet({
  open,
  items,
  onSelect,
  onClose,
}: WorkoutPendingSheetProps) {
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || items.length === 0) return null

  return (
    <div className="workout-pending-sheet" role="presentation">
      <button
        type="button"
        className="workout-pending-sheet__backdrop"
        aria-label="Cerrar pendientes"
        onClick={onClose}
      />
      <div
        className="workout-pending-sheet__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Ejercicios pendientes"
      >
        <div className="workout-pending-sheet__head">
          <div>
            <p className="workout-pending-sheet__kicker">Pendientes</p>
            <p className="workout-pending-sheet__title">
              {items.length === 1
                ? '1 máquina por completar'
                : `${items.length} máquinas por completar`}
            </p>
          </div>
          <button
            type="button"
            className="workout-pending-sheet__close"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>
        <ul className="workout-pending-sheet__list">
          {items.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                className="workout-pending-sheet__item"
                onClick={() => {
                  onSelect(item.id)
                  onClose()
                }}
              >
                <span className="workout-pending-sheet__index" aria-hidden>
                  {i + 1}
                </span>
                <span className="workout-pending-sheet__name">{item.name}</span>
                <span className="workout-pending-sheet__go" aria-hidden>
                  Ir →
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function shortPendingName(name: string): string {
  const trimmed = name.trim()
  if (trimmed.length <= 18) return trimmed
  return `${trimmed.slice(0, 16).trimEnd()}…`
}
