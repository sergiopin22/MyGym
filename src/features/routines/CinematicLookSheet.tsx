import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CINEMATIC_CHARACTERS,
  getStoredCinematicArtId,
  getStoredCinematicCharacterId,
  setStoredCinematicArtId,
  setStoredCinematicCharacterId,
  type CinematicCharacterId,
} from '../../brand/cinematicCharacters'
import {
  getStoredCinematicAccent,
  setStoredCinematicAccent,
  type CinematicAccentId,
} from '../../brand/cinematicAccent'

export function CinematicLookSheet({ onClose }: { onClose: () => void }) {
  const [characterId, setCharacterId] = useState<CinematicCharacterId>(() =>
    getStoredCinematicCharacterId(),
  )
  const [accent, setAccent] = useState<CinematicAccentId>(() =>
    getStoredCinematicAccent(),
  )

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function pickCharacter(id: CinematicCharacterId) {
    const next = CINEMATIC_CHARACTERS.find((c) => c.id === id) ?? CINEMATIC_CHARACTERS[0]
    const currentArt = getStoredCinematicArtId()
    const art = next.arts.find((a) => a.id === currentArt) ?? next.arts[0]
    setCharacterId(id)
    setStoredCinematicCharacterId(id)
    setStoredCinematicArtId(art.id)
  }

  function pickAccent(id: CinematicAccentId) {
    setAccent(id)
    setStoredCinematicAccent(id)
  }

  return createPortal(
    <div className="b-more-sheet b-look-sheet" role="dialog" aria-modal="true" aria-label="Personaje y color">
      <button type="button" className="b-more-sheet__scrim" aria-label="Cerrar" onClick={onClose} />
      <div className="b-more-sheet__panel b-look-sheet__panel">
        <p className="b-look-sheet__kicker">// Tu estilo</p>
        <h2 className="b-look-sheet__title">Personaje y color</h2>

        <p className="b-look-sheet__label">Personaje</p>
        <div className="b-look-sheet__row">
          {CINEMATIC_CHARACTERS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={[
                'b-look-choice',
                c.id === characterId ? 'b-look-choice--on' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => pickCharacter(c.id)}
            >
              {c.id === 'ippo' ? 'Ippo' : 'Asta'}
            </button>
          ))}
        </div>

        <p className="b-look-sheet__label">Color</p>
        <div className="b-look-sheet__row">
          <button
            type="button"
            className={['b-look-choice', accent === 'blue' ? 'b-look-choice--on' : '']
              .filter(Boolean)
              .join(' ')}
            onClick={() => pickAccent('blue')}
          >
            Azul
          </button>
          <button
            type="button"
            className={['b-look-choice', accent === 'red' ? 'b-look-choice--on' : '']
              .filter(Boolean)
              .join(' ')}
            onClick={() => pickAccent('red')}
          >
            Rojo
          </button>
        </div>

        <button type="button" className="b-look-sheet__close" onClick={onClose}>
          Listo
        </button>
      </div>
    </div>,
    document.body,
  )
}
