import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { NumberStepper } from '../../components/NumberStepper'
import { useTheme } from '../../context/ThemeProvider'
import {
  deleteTreadmillSession,
  getLatestTreadmillSession,
  listTreadmillSessions,
  saveTreadmillSession,
  updateTreadmillSession,
} from '../../db/repository'
import type { TreadmillSession } from '../../types'
import { PageHeader } from '../../ui/PageHeader'
import {
  distanceKmFromMph,
  estimateTreadmillCalories,
  formatClock,
  formatTreadmillSummary,
  formatTreadmillWhen,
} from '../../utils/treadmill'

const DURATION_PRESETS = [10, 20, 30, 45, 60] as const

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path
        d="M5.5 12.5 10 17l8.5-9"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconTimer() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <circle cx="12" cy="13" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 10v3.5l2 1.5M9 4h6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconRoad() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <path
        d="M8 21 10.5 3h3L16 21M12 8v2.5M12 14v2.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconFlame() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <path
        d="M12 21c3.5 0 6-2.4 6-6 0-3.2-2-5.2-3.4-6.8-.4 1.6-1.2 2.6-2.6 3.2.2-2.4-.2-4.4-2-6.4C8.2 7.2 6 9.6 6 13c0 3.6 2.5 8 6 8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconRun() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <circle cx="14.5" cy="5.5" r="1.7" fill="currentColor" />
      <path
        d="M7 20l2.2-4.2L13 14l2 3 3 1M9.2 15.8 7 12l3-2 3.5 1.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconIncline() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <path
        d="M4 18h16M6 18 12 8l4 5 2-3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconClock() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 8v4.5l3 1.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function FocusTreadmillForm() {
  const navigate = useNavigate()
  const [speedMph, setSpeedMph] = useState<number | null>(null)
  const [inclinePercent, setInclinePercent] = useState<number | null>(0)
  const [durationMinutes, setDurationMinutes] = useState<number | null>(null)
  const [durationSeconds, setDurationSeconds] = useState<number | null>(0)
  const [calories, setCalories] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [history, setHistory] = useState<TreadmillSession[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedFlash, setSavedFlash] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    listTreadmillSessions(20)
      .then((rows) => {
        if (alive) setHistory(rows)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  function applySession(session: TreadmillSession, asEdit: boolean) {
    setSpeedMph(session.speedMph)
    setInclinePercent(session.inclinePercent)
    setDurationMinutes(session.durationMinutes)
    setDurationSeconds(session.durationSeconds)
    setCalories(session.calories)
    setNote(session.note ?? '')
    setEditingId(asEdit ? session.id : null)
    setError(null)
    setSavedFlash(null)
  }

  function clearForm() {
    setSpeedMph(null)
    setInclinePercent(0)
    setDurationMinutes(null)
    setDurationSeconds(0)
    setCalories(null)
    setNote('')
    setEditingId(null)
    setError(null)
    setSavedFlash(null)
  }

  async function handleUseLast() {
    setError(null)
    try {
      const last = await getLatestTreadmillSession()
      if (!last) {
        setError('Aún no tienes registros de caminadora.')
        return
      }
      applySession(last, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar')
    }
  }

  function buildPayload() {
    if (speedMph == null || durationMinutes == null || calories == null) {
      return null
    }
    return {
      speedMph,
      inclinePercent: inclinePercent ?? 0,
      durationMinutes,
      durationSeconds: durationSeconds ?? 0,
      calories,
      note,
    }
  }

  async function refreshHistory() {
    setHistory(await listTreadmillSessions(20))
  }

  /** Siempre crea un registro nuevo. */
  async function handleCreate() {
    const payload = buildPayload()
    if (!payload) {
      setError('Completa velocidad, tiempo y calorías.')
      return
    }
    setSaving(true)
    setError(null)
    setSavedFlash(null)
    try {
      await saveTreadmillSession(payload)
      await refreshHistory()
      clearForm()
      setSavedFlash('Registro guardado')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate() {
    if (!editingId) return
    const payload = buildPayload()
    if (!payload) {
      setError('Completa velocidad, tiempo y calorías.')
      return
    }
    setSaving(true)
    setError(null)
    setSavedFlash(null)
    try {
      await updateTreadmillSession(editingId, payload)
      await refreshHistory()
      clearForm()
      setSavedFlash('Cambios guardados')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!editingId) return
    if (!window.confirm('¿Eliminar este registro de caminadora?')) return
    setSaving(true)
    setError(null)
    try {
      await deleteTreadmillSession(editingId)
      await refreshHistory()
      clearForm()
      setSavedFlash('Registro eliminado')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="app-safe-top mx-auto flex h-full max-h-full w-full max-w-lg lg:max-w-4xl flex-col overflow-hidden px-4">
      <PageHeader
        kicker="Focus · Cardio"
        title="Caminadora"
        subtitle="Cardio aparte — no cuenta para la meta de constancia."
        className="shrink-0 border-b border-line pb-3"
        back={
          <Link to="/" className="text-sm font-semibold text-muted hover:text-ink">
            ← Inicio
          </Link>
        }
      />
      <div className="mt-3 shrink-0">
        <Button
          variant="secondary"
          className="min-h-11 w-full text-sm"
          onClick={() => void handleUseLast()}
        >
          Usar última sesión
        </Button>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4"
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        {editingId ? (
          <p className="mb-3 text-sm font-semibold text-brand">
            Editando registro · toca otro o limpia para uno nuevo
          </p>
        ) : null}
        <Card className="space-y-4">
          <NumberStepper
            label="Velocidad"
            suffix="mph"
            step={0.1}
            min={0}
            value={speedMph}
            onChange={setSpeedMph}
          />
          <NumberStepper
            label="Inclinación"
            suffix="%"
            step={0.5}
            min={0}
            max={30}
            value={inclinePercent}
            onChange={setInclinePercent}
          />
          <NumberStepper
            label="Minutos"
            suffix="min"
            step={1}
            min={0}
            value={durationMinutes}
            onChange={setDurationMinutes}
          />
          <NumberStepper
            label="Segundos"
            suffix="s"
            step={1}
            min={0}
            max={59}
            value={durationSeconds}
            onChange={(v) => setDurationSeconds(v == null ? 0 : Math.min(59, v))}
          />
          <NumberStepper
            label="Calorías"
            suffix="kcal"
            step={1}
            min={0}
            value={calories}
            onChange={setCalories}
          />
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">
              Nota (opcional)
            </span>
            <textarea
              value={note}
              rows={2}
              maxLength={200}
              placeholder="Ej. post-pierna, intervalos suaves…"
              className="w-full rounded-2xl border border-line bg-surface px-4 py-3 text-base text-fg outline-none placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/25"
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </Card>

        {savedFlash ? (
          <p className="mt-3 rounded-2xl bg-success-soft px-3 py-2 text-sm font-semibold text-accent-strong">
            {savedFlash}
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 text-sm font-medium text-danger">{error}</p>
        ) : null}

        <div className="mt-6 space-y-2">
          <Button fullWidth disabled={saving} onClick={() => void handleCreate()}>
            {saving ? 'Guardando…' : 'Registrar caminadora'}
          </Button>
          {editingId ? (
            <>
              <Button
                fullWidth
                variant="secondary"
                disabled={saving}
                onClick={() => void handleUpdate()}
              >
                Guardar cambios
              </Button>
              <Button
                fullWidth
                variant="secondary"
                disabled={saving}
                onClick={() => void handleDelete()}
              >
                Eliminar registro
              </Button>
              <Button fullWidth variant="ghost" disabled={saving} onClick={clearForm}>
                Cancelar edición
              </Button>
            </>
          ) : (
            <Button fullWidth variant="ghost" onClick={() => navigate('/')}>
              Cancelar
            </Button>
          )}
        </div>

        <section className="mt-8 space-y-3">
          <h2 className="font-display text-lg font-bold">Recientes</h2>
          {loading ? (
            <p className="text-sm text-muted">Cargando…</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-muted">Sin registros todavía.</p>
          ) : (
            <ul className="space-y-2">
              {history.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    className={[
                      'focus-list-row w-full rounded-2xl bg-surface-elevated px-3 py-3 text-left ring-1 ring-line',
                      editingId === row.id ? 'ring-2 ring-brand' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => applySession(row, true)}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      {formatTreadmillWhen(row)}
                    </p>
                    <p className="mt-1 text-sm font-medium text-fg">
                      {formatTreadmillSummary(row)}
                    </p>
                    {row.note ? (
                      <p className="mt-1 text-xs text-muted">{row.note}</p>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function CinematicTreadmill() {
  const [speedMph, setSpeedMph] = useState(4)
  const [inclinePercent, setInclinePercent] = useState(0)
  const [durationMinutes, setDurationMinutes] = useState(20)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [history, setHistory] = useState<TreadmillSession[]>([])
  const [historyOpen, setHistoryOpen] = useState(false)

  useEffect(() => {
    let alive = true
    listTreadmillSessions(40).then((rows) => {
      if (alive) setHistory(rows)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    const main = document.querySelector('main.focus-main')
    if (main instanceof HTMLElement) main.scrollTop = 0
  }, [])

  useEffect(() => {
    if (!historyOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHistoryOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [historyOpen])

  const totalSeconds = durationMinutes * 60
  const distanceKm = useMemo(
    () => distanceKmFromMph(speedMph, totalSeconds),
    [speedMph, totalSeconds],
  )
  const calories = useMemo(
    () => estimateTreadmillCalories(speedMph, inclinePercent, totalSeconds),
    [speedMph, inclinePercent, totalSeconds],
  )

  function nudgeSpeed(delta: number) {
    setSpeedMph((v) => Math.max(0.5, Math.round((v + delta) * 10) / 10))
  }

  function nudgeIncline(delta: number) {
    setInclinePercent((v) =>
      Math.max(0, Math.min(30, Math.round((v + delta) * 2) / 2)),
    )
  }

  function resetForm() {
    setSpeedMph(4)
    setInclinePercent(0)
    setDurationMinutes(20)
    setEditingId(null)
    setError(null)
  }

  function selectSession(row: TreadmillSession) {
    setSpeedMph(row.speedMph)
    setInclinePercent(row.inclinePercent)
    setDurationMinutes(Math.max(1, row.durationMinutes || 20))
    setEditingId(row.id)
    setError(null)
    setFlash(null)
    setHistoryOpen(false)
  }

  async function refreshHistory() {
    setHistory(await listTreadmillSessions(40))
  }

  /** Siempre crea un registro nuevo (no actualiza el seleccionado). */
  async function handleCreate() {
    setSaving(true)
    setError(null)
    setFlash(null)
    try {
      await saveTreadmillSession({
        speedMph,
        inclinePercent,
        durationMinutes,
        durationSeconds: 0,
        calories,
      })
      await refreshHistory()
      resetForm()
      setFlash('Registro guardado')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate() {
    if (!editingId) return
    setSaving(true)
    setError(null)
    setFlash(null)
    try {
      await updateTreadmillSession(editingId, {
        speedMph,
        inclinePercent,
        durationMinutes,
        durationSeconds: 0,
        calories,
      })
      await refreshHistory()
      resetForm()
      setFlash('Cambios guardados')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!editingId) return
    if (!window.confirm('¿Eliminar este registro de caminadora?')) return
    setSaving(true)
    setError(null)
    setFlash(null)
    try {
      await deleteTreadmillSession(editingId)
      await refreshHistory()
      resetForm()
      setFlash('Registro eliminado')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="b-run">
      <div className="b-run-center">
        <header className="b-plates-hero b-plates-hero--plain">
          <div className="b-plates-hero__text">
            <p className="b-plates-hero__kicker">// Cardio</p>
            <h1 className="b-plates-hero__title">Caminadora</h1>
          </div>
          <img
            src="/design-b/tools/treadmill.png"
            alt=""
            className="b-plates-hero__mark"
          />
        </header>

        <div className="b-run-body">
          <section className="b-run-stats" aria-live="polite">
            <div className="b-run-stat">
              <span className="b-run-stat__icon">
                <IconTimer />
              </span>
              <p className="b-run-stat__label">Duración</p>
              <p className="b-run-stat__value">{formatClock(totalSeconds)}</p>
            </div>
            <div className="b-run-stat">
              <span className="b-run-stat__icon">
                <IconRoad />
              </span>
              <p className="b-run-stat__label">Distancia</p>
              <p className="b-run-stat__value">
                {distanceKm.toFixed(2)}
                <span>km</span>
              </p>
            </div>
            <div className="b-run-stat">
              <span className="b-run-stat__icon">
                <IconFlame />
              </span>
              <p className="b-run-stat__label">Calorías</p>
              <p className="b-run-stat__value">
                {calories}
                <span>kcal</span>
              </p>
            </div>
          </section>

          <section className="b-run-controls">
            <div className="b-run-control">
              <span className="b-run-control__icon">
                <IconRun />
              </span>
              <div className="b-run-control__copy">
                <p className="b-run-control__label">Velocidad</p>
                <div className="b-run-stepper">
                  <button
                    type="button"
                    className="b-run-stepper__btn"
                    aria-label="Bajar velocidad"
                    onClick={() => nudgeSpeed(-0.1)}
                  >
                    −
                  </button>
                  <p className="b-run-stepper__value">
                    {speedMph.toFixed(1)}
                    <span>mph</span>
                  </p>
                  <button
                    type="button"
                    className="b-run-stepper__btn"
                    aria-label="Subir velocidad"
                    onClick={() => nudgeSpeed(0.1)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="b-run-control">
              <span className="b-run-control__icon">
                <IconIncline />
              </span>
              <div className="b-run-control__copy">
                <p className="b-run-control__label">Inclinación</p>
                <div className="b-run-stepper">
                  <button
                    type="button"
                    className="b-run-stepper__btn"
                    aria-label="Bajar inclinación"
                    onClick={() => nudgeIncline(-0.5)}
                  >
                    −
                  </button>
                  <p className="b-run-stepper__value">
                    {inclinePercent}
                    <span>%</span>
                  </p>
                  <button
                    type="button"
                    className="b-run-stepper__btn"
                    aria-label="Subir inclinación"
                    onClick={() => nudgeIncline(0.5)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="b-run-control">
              <span className="b-run-control__icon">
                <IconClock />
              </span>
              <div className="b-run-control__copy">
                <p className="b-run-control__label">Duración</p>
                <div className="b-run-presets" role="group" aria-label="Minutos">
                  {DURATION_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={[
                        'b-run-preset',
                        durationMinutes === m ? 'b-run-preset--on' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => setDurationMinutes(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {editingId ? (
            <p className="b-run-editing">Editando · Registrar crea uno nuevo</p>
          ) : null}
          {flash ? <p className="b-run-flash">{flash}</p> : null}
          {error ? <p className="b-run-error">{error}</p> : null}
        </div>

        <div className="b-run-actions">
          <button
            type="button"
            className="b-run-cta"
            disabled={saving}
            onClick={() => void handleCreate()}
          >
            <IconCheck />
            {saving ? 'Guardando…' : 'Registrar caminadora'}
          </button>
          {editingId ? (
            <div className="b-run-edit-actions">
              <button
                type="button"
                className="b-run-action"
                disabled={saving}
                onClick={() => void handleUpdate()}
              >
                Guardar cambios
              </button>
              <button
                type="button"
                className="b-run-action b-run-action--danger"
                disabled={saving}
                onClick={() => void handleDelete()}
              >
                Eliminar
              </button>
            </div>
          ) : null}
          {editingId ? (
            <button
              type="button"
              className="b-run-action b-run-action--wide"
              disabled={saving}
              onClick={resetForm}
            >
              Cancelar edición
            </button>
          ) : null}
          <button
            type="button"
            className="b-run-history-btn"
            onClick={() => setHistoryOpen(true)}
          >
            Recientes{history.length > 0 ? ` (${history.length})` : ''}
          </button>
          <Link to="/" className="b-run-home">
            Ir a Inicio
          </Link>
        </div>
      </div>

      {historyOpen ? (
        <div
          className="b-run-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Recientes de caminadora"
        >
          <button
            type="button"
            className="b-run-sheet__scrim"
            aria-label="Cerrar"
            onClick={() => setHistoryOpen(false)}
          />
          <div className="b-run-sheet__panel">
            <div className="b-run-sheet__head">
              <p className="b-run-sheet__kicker">// Cardio</p>
              <h2 className="b-run-sheet__title">Recientes</h2>
              <button
                type="button"
                className="b-run-sheet__close"
                onClick={() => setHistoryOpen(false)}
              >
                Cerrar
              </button>
            </div>
            {history.length === 0 ? (
              <p className="b-run-history__empty">Sin registros todavía.</p>
            ) : (
              <ul className="b-run-history__list">
                {history.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      className={[
                        'b-run-history__item',
                        editingId === row.id ? 'b-run-history__item--on' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => selectSession(row)}
                    >
                      <span>{formatTreadmillWhen(row)}</span>
                      <strong>{formatTreadmillSummary(row)}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function TreadmillPage() {
  const { uiLayout } = useTheme()
  if (uiLayout === 'cinematic') return <CinematicTreadmill />
  return <FocusTreadmillForm />
}
