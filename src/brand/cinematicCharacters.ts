/** Galería de personajes exclusiva del Diseño B (cinematic). */

import { getStoredCinematicAccent } from './cinematicAccent'

export type CinematicCharacterId = 'ippo' | 'asta'

export type CinematicArtId =
  | 'ippo-wraps'
  | 'ippo-punch'
  | 'ippo-towel'
  | 'asta-sword-aura'
  | 'asta-sword-energy'
  | 'asta-sword-shoulder'

export interface CinematicArt {
  id: CinematicArtId
  characterId: CinematicCharacterId
  label: string
  src: string
  /** Ancla de encuadre (cara/torso) para object-fit: cover. */
  objectPosition: string
}

export interface CinematicCharacter {
  id: CinematicCharacterId
  name: string
  series: string
  arts: CinematicArt[]
}

export const CINEMATIC_CHARACTER_STORAGE_KEY = 'mi-gym-cinematic-character'
export const CINEMATIC_ART_STORAGE_KEY = 'mi-gym-cinematic-art'

export const CINEMATIC_CHARACTERS: CinematicCharacter[] = [
  {
    id: 'ippo',
    name: 'Ippo Makunouchi',
    series: 'Hajime no Ippo',
    arts: [
      {
        id: 'ippo-wraps',
        characterId: 'ippo',
        label: 'Vendajes',
        src: '/design-b/characters/ippo/wraps.jpg',
        objectPosition: '50% 10%',
      },
      {
        id: 'ippo-punch',
        characterId: 'ippo',
        label: 'Gancho',
        src: '/design-b/characters/ippo/punch.jpg',
        // Cara arriba-centro; el guante grande queda a la izquierda.
        objectPosition: '58% 12%',
      },
      {
        id: 'ippo-towel',
        characterId: 'ippo',
        label: 'Toalla',
        src: '/design-b/characters/ippo/towel.jpg',
        objectPosition: '50% 8%',
      },
    ],
  },
  {
    id: 'asta',
    name: 'Asta',
    series: 'Black Clover',
    arts: [
      {
        id: 'asta-sword-aura',
        characterId: 'asta',
        label: 'Aura',
        src: '/design-b/characters/asta/sword-aura.jpg',
        objectPosition: '52% 10%',
      },
      {
        id: 'asta-sword-energy',
        characterId: 'asta',
        label: 'Energía',
        src: '/design-b/characters/asta/sword-energy.jpg',
        // Cara arriba; la espada ocupa el tercio inferior.
        objectPosition: '54% 6%',
      },
      {
        id: 'asta-sword-shoulder',
        characterId: 'asta',
        label: 'Espada',
        src: '/design-b/characters/asta/sword-shoulder.jpg',
        // Prioriza cara/torso; la hoja va a la derecha.
        objectPosition: '44% 8%',
      },
    ],
  },
]

export const DEFAULT_CINEMATIC_CHARACTER_ID: CinematicCharacterId = 'ippo'
export const DEFAULT_CINEMATIC_ART_ID: CinematicArtId = 'ippo-punch'

const ALL_ARTS = CINEMATIC_CHARACTERS.flatMap((c) => c.arts)

export function isCinematicCharacterId(
  value: string,
): value is CinematicCharacterId {
  return CINEMATIC_CHARACTERS.some((c) => c.id === value)
}

export function isCinematicArtId(value: string): value is CinematicArtId {
  return ALL_ARTS.some((a) => a.id === value)
}

export function getStoredCinematicCharacterId(): CinematicCharacterId {
  try {
    const raw = localStorage.getItem(CINEMATIC_CHARACTER_STORAGE_KEY)
    if (raw && isCinematicCharacterId(raw)) return raw
  } catch {
    /* ignore */
  }
  return DEFAULT_CINEMATIC_CHARACTER_ID
}

export function getStoredCinematicArtId(): CinematicArtId {
  try {
    const raw = localStorage.getItem(CINEMATIC_ART_STORAGE_KEY)
    if (raw && isCinematicArtId(raw)) return raw
  } catch {
    /* ignore */
  }
  return DEFAULT_CINEMATIC_ART_ID
}

export const CINEMATIC_ART_CHANGE_EVENT = 'mi-gym-cinematic-art-change'

function notifyCinematicArtChange() {
  try {
    window.dispatchEvent(new Event(CINEMATIC_ART_CHANGE_EVENT))
  } catch {
    /* ignore */
  }
}

export function setStoredCinematicCharacterId(id: CinematicCharacterId): void {
  try {
    localStorage.setItem(CINEMATIC_CHARACTER_STORAGE_KEY, id)
  } catch {
    /* ignore */
  }
  notifyCinematicArtChange()
}

export function setStoredCinematicArtId(id: CinematicArtId): void {
  try {
    localStorage.setItem(CINEMATIC_ART_STORAGE_KEY, id)
  } catch {
    /* ignore */
  }
  notifyCinematicArtChange()
}

export function getCinematicCharacter(
  id: CinematicCharacterId,
): CinematicCharacter {
  return (
    CINEMATIC_CHARACTERS.find((c) => c.id === id) ?? CINEMATIC_CHARACTERS[0]
  )
}

export function getCinematicArt(id: CinematicArtId): CinematicArt {
  return applyCinematicAccentArt(ALL_ARTS.find((a) => a.id === id) ?? ALL_ARTS[0])
}

/** Props de <img> para héroes cinematic (src + encuadre). */
export function cinematicArtImgProps(art: CinematicArt): {
  src: string
  style: { objectPosition: string }
} {
  return {
    src: art.src,
    style: { objectPosition: art.objectPosition },
  }
}

/** Si la art no pertenece al personaje, usa la primera del personaje. */
export function resolveCinematicArt(
  characterId: CinematicCharacterId,
  artId: CinematicArtId,
): CinematicArt {
  const character = getCinematicCharacter(characterId)
  return applyCinematicAccentArt(
    character.arts.find((a) => a.id === artId) ?? character.arts[0],
  )
}

/**
 * Pantallas del Diseño B que muestran un héroe.
 * Cada slot rota una ilustración distinta del mismo personaje
 * (anclado en la art preferida del usuario).
 */
export type CinematicArtSlot =
  | 'hoy'
  | 'semana'
  | 'meta'
  | 'historial'
  | 'historial-detail'
  | 'pr'
  | 'rutinas'
  | 'more'
  | 'avatar'
  | 'discos'

const SLOT_OFFSET: Record<CinematicArtSlot, number> = {
  hoy: 0,
  avatar: 0,
  discos: 0,
  semana: 1,
  historial: 1,
  rutinas: 1,
  more: 1,
  meta: 2,
  'historial-detail': 2,
  pr: 2,
}

/** Cada pantalla tiene su póster. No depende de la ilustración anclada. */
const SCREEN_ART: Record<
  CinematicCharacterId,
  readonly [CinematicArtId, CinematicArtId, CinematicArtId]
> = {
  ippo: ['ippo-punch', 'ippo-towel', 'ippo-wraps'],
  asta: ['asta-sword-aura', 'asta-sword-energy', 'asta-sword-shoulder'],
}

/** Misma serie/personaje; ilustración fija por pantalla. */
export function resolveCinematicArtForSlot(
  characterId: CinematicCharacterId,
  preferredArtId: CinematicArtId,
  slot: CinematicArtSlot,
): CinematicArt {
  const character = getCinematicCharacter(characterId)
  const arts = character.arts
  if (arts.length === 0) {
    return resolveCinematicArt(characterId, preferredArtId)
  }
  const id = SCREEN_ART[characterId][SLOT_OFFSET[slot]]
  const art = arts.find((a) => a.id === id) ?? arts[0]
  return applyCinematicAccentArt(art)
}

/**
 * Ilustración según el color del Diseño B.
 * Azul conserva el set actual e integra el póster del ring en azul.
 * Rojo usa las ilustraciones hechas para ese color.
 */
const ACCENT_ART: Record<
  'blue' | 'red',
  Partial<Record<CinematicArtId, Pick<CinematicArt, 'src' | 'objectPosition' | 'label'>>>
> = {
  blue: {
    'ippo-wraps': {
      label: 'Ring',
      src: '/design-b/characters/ippo/blue-ring.webp',
      objectPosition: '50% 28%',
    },
  },
  red: {
    'ippo-punch': {
      label: 'Guardia',
      src: '/design-b/characters/ippo/red-guard.webp',
      objectPosition: '74% 20%',
    },
    'ippo-towel': {
      label: 'Gancho',
      src: '/design-b/characters/ippo/red-punch.webp',
      objectPosition: '58% 16%',
    },
    'ippo-wraps': {
      label: 'Ring',
      src: '/design-b/characters/ippo/red-ring.webp',
      objectPosition: '50% 28%',
    },
    'asta-sword-aura': {
      label: 'Aura',
      src: '/design-b/characters/asta/red-wide.webp',
      objectPosition: '72% 18%',
    },
    'asta-sword-energy': {
      label: 'Espada',
      src: '/design-b/characters/asta/red-vertical.webp',
      objectPosition: '50% 12%',
    },
    'asta-sword-shoulder': {
      label: 'Detalle',
      src: '/design-b/characters/asta/red-vertical.webp',
      objectPosition: '48% 10%',
    },
  },
}

/** Póster de Hoy, Semana y Meta, en ese orden, con el color activo. */
export function cinematicScreenArts(
  characterId: CinematicCharacterId,
): CinematicArt[] {
  const character = getCinematicCharacter(characterId)
  return SCREEN_ART[characterId].map((id) => {
    const art = character.arts.find((a) => a.id === id) ?? character.arts[0]
    return applyCinematicAccentArt(art)
  })
}

export function applyCinematicAccentArt(art: CinematicArt): CinematicArt {
  const look = ACCENT_ART[getStoredCinematicAccent()][art.id]
  if (!look) return art
  return {
    ...art,
    label: look.label ?? art.label,
    src: look.src,
    objectPosition: look.objectPosition,
  }
}
