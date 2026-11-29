import { useEffect, useMemo, useState } from 'react'
import { useTheme } from '../../context/ThemeProvider'
import { useWeightUnit } from '../../context/WeightUnitProvider'
import type { WeightUnit } from '../../utils/weight'

const PLATES_LB = [45, 35, 25, 10, 5, 2.5] as const
const PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25] as const

function platesFor(unit: WeightUnit): readonly number[] {
  return unit === 'kg' ? PLATES_KG : PLATES_LB
}

function formatPlate(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n)
}

function formatTotal(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10)
}

function summarize(plates: number[]): string {
  if (plates.length === 0) return 'Sin discos'
  const counts = new Map<number, number>()
  for (const p of plates) {
    counts.set(p, (counts.get(p) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([w, c]) => `${c}×${formatPlate(w)}`)
    .join(' + ')
}

function countMap(plates: number[]): Map<number, number> {
  const counts = new Map<number, number>()
  for (const p of plates) {
    counts.set(p, (counts.get(p) ?? 0) + 1)
  }
  return counts
}

export function PlateCalcIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  )
}

function IconUndo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <path
        d="M9 7 5 11l4 4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 11h9.5a4.5 4.5 0 1 1 0 9H12"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconTrash() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <path
        d="M5 7h14M10 7V5h4v2M8 7l1 12h6l1-12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

interface PlateCalculatorProps {
  /** Si hay onClose, muestra botón Salir (p. ej. desde el entreno). */
  onClose?: () => void
  compact?: boolean
}

/** Calculadora de discos. Cinematic: solo discos por lado (sin barra). */
export function PlateCalculator({ onClose, compact = false }: PlateCalculatorProps) {
  const { uiLayout } = useTheme()
  const cinematic = uiLayout === 'cinematic'
  const { unit, label } = useWeightUnit()
  const options = useMemo(() => platesFor(unit), [unit])
  const [plates, setPlates] = useState<number[]>([])
  const [lastAdded, setLastAdded] = useState<number | null>(null)

  useEffect(() => {
    setPlates([])
    setLastAdded(null)
  }, [unit])

  const perSide = useMemo(
    () => plates.reduce((sum, p) => sum + p, 0),
    [plates],
  )
  const plateCounts = useMemo(() => countMap(plates), [plates])
  const activeRows = useMemo(
    () =>
      [...plateCounts.entries()]
        .filter(([, c]) => c > 0)
        .sort((a, b) => b[0] - a[0]),
    [plateCounts],
  )
  const platePieces = plates.length
  const bothSides = perSide * 2
  const total = perSide

  function addPlate(weight: number) {
    setPlates((prev) => [...prev, weight])
    setLastAdded(weight)
  }

  function removeOne(weight: number) {
    setPlates((prev) => {
      const idx = prev.lastIndexOf(weight)
      if (idx < 0) return prev
      return [...prev.slice(0, idx), ...prev.slice(idx + 1)]
    })
  }

  function undoLast() {
    setPlates((prev) => {
      if (prev.length === 0) return prev
      const next = prev.slice(0, -1)
      setLastAdded(next.length ? next[next.length - 1]! : null)
      return next
    })
  }

  function clearAll() {
    setPlates([])
    setLastAdded(null)
  }

  if (cinematic) {
    return (
      <div
        className={[
          'b-plates',
          compact ? 'b-plates--compact' : 'b-plates--screen',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <header
          className={
            compact ? 'b-plates-compact-head' : 'b-plates-hero b-plates-hero--plain'
          }
        >
          <div className="b-plates-hero__text">
            <p className="b-plates-hero__kicker">// Tools</p>
            <h1 className="b-plates-hero__title">Discos</h1>
          </div>
          <img
            src="/design-b/tools/plates.webp"
            alt=""
            className="b-plates-hero__mark"
          />
        </header>

        <div className="b-plates-body">
          <section
            className="b-plates-board"
            aria-live="polite"
            aria-label={`Por lado ${formatTotal(total)} ${label}`}
          >
            <div className="b-plates-board__hero">
              <p className="b-plates-board__label">Por lado</p>
              <p className="b-plates-board__value">
                {formatTotal(total)}
                <span>{label}</span>
              </p>
            </div>
            <div className="b-plates-board__chips">
              <span className="b-plates-chip">
                <strong>{platePieces}</strong> disco{platePieces === 1 ? '' : 's'}
              </span>
              <span className="b-plates-chip">
                Ambos <strong>{formatTotal(bothSides)}</strong> {label}
              </span>
            </div>
          </section>

          {activeRows.length > 0 ? (
            <section className="b-plates-loaded">
              <ul className="b-plates-rows">
                {activeRows.map(([weight, count]) => (
                  <li key={weight} className="b-plates-row">
                    <span className="b-plates-row__name">
                      {formatPlate(weight)} {label}
                    </span>
                    <div className="b-plates-stepper">
                      <button
                        type="button"
                        className="b-plates-stepper__btn"
                        aria-label={`Quitar un disco de ${formatPlate(weight)}`}
                        onClick={() => removeOne(weight)}
                      >
                        −
                      </button>
                      <span className="b-plates-stepper__n">{count}</span>
                      <button
                        type="button"
                        className="b-plates-stepper__btn"
                        aria-label={`Agregar un disco de ${formatPlate(weight)}`}
                        onClick={() => addPlate(weight)}
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="b-plates-add">
            <div className="b-plates-add__head">
              <p className="b-plates-section-label">Elegir disco</p>
              <p className="b-plates-add__hint">{label}</p>
            </div>
            <div className="b-plates-grid">
              {options.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={[
                    'b-plates-plate',
                    lastAdded === w ? 'b-plates-plate--on' : '',
                    (plateCounts.get(w) ?? 0) > 0 ? 'b-plates-plate--used' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => addPlate(w)}
                >
                  <span className="b-plates-plate__w">{formatPlate(w)}</span>
                  <span className="b-plates-plate__u">{label}</span>
                  {(plateCounts.get(w) ?? 0) > 0 ? (
                    <span className="b-plates-plate__count">
                      ×{plateCounts.get(w)}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="b-plates-footer">
          <div className="b-plates-actions">
            <button
              type="button"
              className="b-plates-action b-plates-action--ghost"
              disabled={plates.length === 0}
              onClick={undoLast}
            >
              <IconUndo />
              Deshacer
            </button>
            <button
              type="button"
              className="b-plates-action"
              disabled={plates.length === 0}
              onClick={clearAll}
            >
              <IconTrash />
              Limpiar
            </button>
          </div>

          {onClose ? (
            <button type="button" className="b-plates-exit" onClick={onClose}>
              Salir
            </button>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div
      className={[
        'plate-calc mx-auto w-full max-w-lg space-y-5',
        compact ? 'plate-calc--compact' : '',
      ].join(' ')}
    >
      <header>
        <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-brand">
          Herramienta
        </p>
        <h1
          className={[
            'mt-1 font-display font-extrabold text-fg',
            compact ? 'text-2xl' : 'text-3xl',
          ].join(' ')}
        >
          Calculadora de discos
        </h1>
        <p className="mt-2 text-sm text-muted">
          Toca los discos que vas a poner. Solo suma piezas — sin barra.
        </p>
      </header>

      <section className="plate-calc__total" aria-live="polite">
        <p className="plate-calc__total-label">Total</p>
        <p className="plate-calc__total-value">
          {formatTotal(total)}
          <span>{label}</span>
        </p>
        <p className="plate-calc__breakdown">{summarize(plates)}</p>
      </section>

      <section>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
          Agregar disco ({label})
        </p>
        <div className="plate-calc__grid">
          {options.map((w) => (
            <button
              key={w}
              type="button"
              className="plate-calc__plate"
              onClick={() => addPlate(w)}
            >
              <span className="plate-calc__plate-w">{formatPlate(w)}</span>
              <span className="plate-calc__plate-u">{label}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="plate-calc__action"
          disabled={plates.length === 0}
          onClick={undoLast}
        >
          Quitar último
        </button>
        <button
          type="button"
          className="plate-calc__action plate-calc__action--ghost"
          disabled={plates.length === 0}
          onClick={clearAll}
        >
          Limpiar
        </button>
      </div>

      {plates.length > 0 ? (
        <section className="plate-calc__stack" aria-label="Discos agregados">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            Orden ({plates.length})
          </p>
          <ol className="plate-calc__chips">
            {plates.map((w, i) => (
              <li key={`${w}-${i}`} className="plate-calc__chip">
                {formatPlate(w)}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {onClose ? (
        <button type="button" className="plate-calc__exit" onClick={onClose}>
          Salir
        </button>
      ) : null}
    </div>
  )
}
