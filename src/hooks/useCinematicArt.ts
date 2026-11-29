import { useCallback, useEffect, useState } from 'react'
import {
  CINEMATIC_ART_CHANGE_EVENT,
  getCinematicCharacter,
  getStoredCinematicArtId,
  getStoredCinematicCharacterId,
  resolveCinematicArtForSlot,
  type CinematicArt,
  type CinematicArtSlot,
  type CinematicCharacter,
} from '../brand/cinematicCharacters'
import { useTheme } from '../context/ThemeProvider'

/** Arte activo del Diseño B; se refresca al cambiar personaje/ilustración. */
export function useCinematicArt(slot: CinematicArtSlot = 'hoy'): {
  active: boolean
  character: CinematicCharacter
  art: CinematicArt
  /** Otra ilustración del mismo personaje para otra pantalla. */
  artFor: (nextSlot: CinematicArtSlot) => CinematicArt
  refresh: () => void
} {
  const { uiLayout } = useTheme()
  const [tick, setTick] = useState(0)

  const refresh = useCallback(() => setTick((n) => n + 1), [])

  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (
        e.key === 'mi-gym-cinematic-art' ||
        e.key === 'mi-gym-cinematic-character' ||
        e.key === 'mi-gym-ui-layout'
      ) {
        refresh()
      }
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener(CINEMATIC_ART_CHANGE_EVENT, refresh)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(CINEMATIC_ART_CHANGE_EVENT, refresh)
    }
  }, [refresh])

  useEffect(() => {
    refresh()
  }, [uiLayout, refresh])

  void tick
  const characterId = getStoredCinematicCharacterId()
  const artId = getStoredCinematicArtId()
  const character = getCinematicCharacter(characterId)
  const artFor = useCallback(
    (nextSlot: CinematicArtSlot) =>
      resolveCinematicArtForSlot(characterId, artId, nextSlot),
    [characterId, artId],
  )
  const art = artFor(slot)

  return {
    active: uiLayout === 'cinematic',
    character,
    art,
    artFor,
    refresh,
  }
}
