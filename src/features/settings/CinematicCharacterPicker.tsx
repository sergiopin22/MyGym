import { useState } from 'react'
import { Card } from '../../components/Card'
import {
  CINEMATIC_CHARACTERS,
  applyCinematicAccentArt,
  getCinematicArt,
  getStoredCinematicArtId,
  getStoredCinematicCharacterId,
  resolveCinematicArt,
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
  const art = resolveCinematicArt(characterId, artId)

  function pickCharacter(id: CinematicCharacterId) {
    const next = CINEMATIC_CHARACTERS.find((c) => c.id === id) ?? CINEMATIC_CHARACTERS[0]
    const nextArt = next.arts[0]
    setCharacterId(id)
    setArtId(nextArt.id)
    setStoredCinematicCharacterId(id)
    setStoredCinematicArtId(nextArt.id)
    scheduleCloudSync({ delayMs: 2500 })
  }

  function pickArt(id: CinematicArtId) {
    const selected = getCinematicArt(id)
    setArtId(id)
    setCharacterId(selected.characterId)
    setStoredCinematicArtId(id)
    setStoredCinematicCharacterId(selected.characterId)
    scheduleCloudSync({ delayMs: 2500 })
  }

  // setStored* ya dispara el evento de refresh en Home/Rutinas.

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold">Personaje · Diseño B</h2>
        <p className="mt-1 text-sm text-muted">
          Solo Ippo y Asta. Eliges el anime y las ilustraciones de ese personaje
          se alternan entre pantallas (Hoy, Semana, Meta, Historial…).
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
          {character.arts.map((raw) => {
            const a = applyCinematicAccentArt(raw)
            return (
            <button
              key={a.id}
              type="button"
              className={[
                'b-char-gallery__art',
                a.id === art.id ? 'b-char-gallery__art--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={a.label}
              onClick={() => pickArt(a.id)}
            >
              <img
                src={a.src}
                alt=""
                style={{ objectPosition: a.objectPosition }}
              />
            </button>
            )
          })}
        </div>
      </div>
    </Card>
  )
}
