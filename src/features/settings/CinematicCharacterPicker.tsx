import { useState } from 'react'
import { Card } from '../../components/Card'
import {
  CINEMATIC_CHARACTERS,
  cinematicScreenArts,
  getStoredCinematicArtId,
  getStoredCinematicCharacterId,
  resolveCinematicArtForSlot,
  setStoredCinematicArtId,
  setStoredCinematicCharacterId,
  type CinematicArtId,
  type CinematicCharacterId,
} from '../../brand/cinematicCharacters'
import { useTheme } from '../../context/ThemeProvider'
import { scheduleCloudSync } from '../../sync/autoSync'

export function CinematicCharacterPicker() {
  const { uiLayout } = useTheme()
  const [characterId, setCharacterId] = useState<CinematicCharacterId>(() =>
    getStoredCinematicCharacterId(),
  )
  const [artId, setArtId] = useState<CinematicArtId>(() =>
    getStoredCinematicArtId(),
  )

  if (uiLayout !== 'cinematic') return null

  const character =
    CINEMATIC_CHARACTERS.find((c) => c.id === characterId) ??
    CINEMATIC_CHARACTERS[0]
  const art = resolveCinematicArtForSlot(characterId, artId, 'hoy')

  function pickCharacter(id: CinematicCharacterId) {
    const next = CINEMATIC_CHARACTERS.find((c) => c.id === id) ?? CINEMATIC_CHARACTERS[0]
    const nextArt = next.arts[0]
    setCharacterId(id)
    setArtId(nextArt.id)
    setStoredCinematicCharacterId(id)
    setStoredCinematicArtId(nextArt.id)
    scheduleCloudSync({ delayMs: 2500 })
  }

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold">Personaje · Diseño B</h2>
        <p className="mt-1 text-sm text-muted">
          Solo Ippo y Asta. Hoy, Semana y Meta tienen cada una su póster.
          El color azul o rojo cambia el set, sin mezclar los nombres.
        </p>
      </div>

      <div className="b-char-gallery">
        <div className="b-char-gallery__preview">
          <img
            src={art.src}
            alt={`${character.name} — ${art.label}`}
            style={{ objectPosition: art.objectPosition }}
          />
        </div>

        <div className="b-char-gallery__chars">
          {CINEMATIC_CHARACTERS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={[
                'b-char-gallery__char',
                c.id === characterId ? 'b-char-gallery__char--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => pickCharacter(c.id)}
            >
              <p className="b-char-gallery__char-name">{c.name}</p>
              <p className="b-char-gallery__char-series">{c.series}</p>
            </button>
          ))}
        </div>

        <div className="b-char-gallery__arts">
          {cinematicScreenArts(character.id).map((a, index) => {
            const screen = ['Hoy', 'Semana', 'Meta'][index] ?? ''
            return (
            <figure key={a.id} className="b-char-gallery__art">
              <img
                src={a.src}
                alt={`${screen}: ${a.label}`}
                style={{ objectPosition: a.objectPosition }}
              />
              <figcaption className="b-char-gallery__art-label">
                {screen}
                <span>{a.label}</span>
              </figcaption>
            </figure>
            )
          })}
        </div>
      </div>
    </Card>
  )
}
