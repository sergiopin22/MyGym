import { useEffect, useRef, useState } from 'react'
import {
  FINAL_TICK_SECONDS,
  getTimerDesign,
  getTimerTone,
  playFinalTick,
  playTimerDoneAlarm,
  stopTimerAlarm,
  unlockTimerAudio,
} from '../../utils/restTimer'
import { TimerFullscreen } from '../tools/TimerFullscreen'

/** Descanso entre series del mismo ejercicio. */
const SERIES_REST_SEC = 180
/** Descanso tras calentamiento / cambio de máquina. */
const WARMUP_REST_SEC = 120

type Phase = 'idle' | 'running' | 'done'

export function WorkoutRestTimer() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [targetSec, setTargetSec] = useState(SERIES_REST_SEC)
  const [title, setTitle] = useState('Descanso')
  const [startedAt, setStartedAt] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const cuedRef = useRef(false)
  const lastTickSecRef = useRef<number | null>(null)

  useEffect(() => {
    if (phase !== 'running') return

    function tick() {
      const elapsed = Math.max(0, Date.now() - startedAt)
      setElapsedMs(elapsed)
      const elapsedSec = elapsed / 1000
      const remaining = Math.max(0, targetSec - elapsedSec)
      const remainFloor = Math.ceil(remaining)

      if (
        remaining > 0 &&
        remainFloor <= FINAL_TICK_SECONDS &&
        remainFloor >= 1 &&
        lastTickSecRef.current !== remainFloor
      ) {
        lastTickSecRef.current = remainFloor
        playFinalTick(remainFloor)
      }

      if (elapsed >= targetSec * 1000 && !cuedRef.current) {
        cuedRef.current = true
        playTimerDoneAlarm(getTimerTone())
        setPhase('done')
      }
    }

    tick()
    const id = window.setInterval(tick, 150)
    return () => window.clearInterval(id)
  }, [phase, startedAt, targetSec])

  useEffect(() => () => stopTimerAlarm(), [])

  function dismiss() {
    stopTimerAlarm()
    cuedRef.current = true
    lastTickSecRef.current = null
    setPhase('idle')
  }

  function startRest(sec: number, label: string) {
    stopTimerAlarm()
    void unlockTimerAudio()
    cuedRef.current = false
    lastTickSecRef.current = null
    setTitle(label)
    setTargetSec(sec)
    setStartedAt(Date.now())
    setElapsedMs(0)
    setPhase('running')
  }

  const elapsedSec = elapsedMs / 1000
  const fabsHidden = phase === 'running' || phase === 'done'

  return (
    <>
      <div
        className={[
          'workout-rest-fabs',
          fabsHidden ? 'workout-rest-fabs--hidden' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-hidden={fabsHidden}
      >
        <button
          type="button"
          className="workout-rest-fab workout-rest-fab--warmup"
          aria-label="Temporizador de calentamiento, 2 minutos"
          onClick={() => startRest(WARMUP_REST_SEC, 'Calentamiento')}
          tabIndex={fabsHidden ? -1 : 0}
        >
          <span className="workout-rest-fab__time">2</span>
          <span className="workout-rest-fab__unit">min</span>
        </button>
        <button
          type="button"
          className="workout-rest-fab workout-rest-fab--series"
          aria-label="Temporizador de descanso entre series, 3 minutos"
          onClick={() => startRest(SERIES_REST_SEC, 'Descanso')}
          tabIndex={fabsHidden ? -1 : 0}
        >
          <span className="workout-rest-fab__time">3</span>
          <span className="workout-rest-fab__unit">min</span>
        </button>
      </div>

      {phase === 'running' || phase === 'done' ? (
        <TimerFullscreen
          phase={phase}
          elapsedSec={elapsedSec}
          targetSec={targetSec}
          design={getTimerDesign()}
          title={title}
          primaryLabel="Empezar serie"
          onPrimary={dismiss}
          footer={
            phase === 'done' ? (
              <p>Alarma on. Toca “Empezar serie” para callarla.</p>
            ) : (
              <p>
                Pantalla completa · tick en los últimos {FINAL_TICK_SECONDS}s.
                Puedes cortar antes con el botón.
              </p>
            )
          }
        />
      ) : null}
    </>
  )
}
