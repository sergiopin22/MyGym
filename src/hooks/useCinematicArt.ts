import { useCallback, useEffect, useState } from 'react'
import {
  CINEMATIC_ART_CHANGE_EVENT,
  getStoredCinematicArtId,
  getStoredCinematicCharacterId,
  resolveCinematicArt,
  type CinematicArt,
  type CinematicCharacter,
  getCinematicCharacter,
} from '../brand/cinematicCharacters'
import { useTheme } from '../context/ThemeProvider'

/** Arte activo del Diseño B; se refresca al cambiar personaje/ilustración. */
export function useCinematicArt(): {
  active: boolean
  character: CinematicCharacter
  art: CinematicArt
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
  const art = resolveCinematicArt(characterId, artId)

  return {
    active: uiLayout === 'cinematic',
    character,
    art,
    refresh,
  }
}
