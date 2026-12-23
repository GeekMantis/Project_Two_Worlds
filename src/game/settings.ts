import type { StorageLike } from '../systems/save-state.ts'

export interface GameSettings {
  masterVolume: number
  largeText: boolean
  highContrast: boolean
  reducedMotion: boolean
  subtitles: boolean
  visualSoundCues: boolean
}

export const GAME_SETTINGS_KEY = 'project-two-worlds-settings'

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  masterVolume: 1,
  largeText: false,
  highContrast: false,
  reducedMotion: false,
  subtitles: true,
  visualSoundCues: true,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function loadGameSettings(
  storage: StorageLike,
  key = GAME_SETTINGS_KEY,
): GameSettings {
  const serialized = storage.getItem(key)
  if (serialized === null) return { ...DEFAULT_GAME_SETTINGS }

  const value: unknown = JSON.parse(serialized)
  if (
    !isRecord(value) ||
    typeof value.masterVolume !== 'number' ||
    !Number.isFinite(value.masterVolume) ||
    value.masterVolume < 0 ||
    value.masterVolume > 1 ||
    (value.largeText !== undefined && typeof value.largeText !== 'boolean') ||
    (value.highContrast !== undefined &&
      typeof value.highContrast !== 'boolean') ||
    (value.reducedMotion !== undefined &&
      typeof value.reducedMotion !== 'boolean') ||
    (value.subtitles !== undefined && typeof value.subtitles !== 'boolean') ||
    (value.visualSoundCues !== undefined &&
      typeof value.visualSoundCues !== 'boolean')
  ) {
    throw new Error('Invalid saved game settings')
  }

  const readBoolean = (property: string, fallback: boolean): boolean =>
    typeof value[property] === 'boolean' ? value[property] : fallback

  return {
    masterVolume: value.masterVolume,
    largeText: readBoolean('largeText', DEFAULT_GAME_SETTINGS.largeText),
    highContrast: readBoolean(
      'highContrast',
      DEFAULT_GAME_SETTINGS.highContrast,
    ),
    reducedMotion: readBoolean(
      'reducedMotion',
      DEFAULT_GAME_SETTINGS.reducedMotion,
    ),
    subtitles: readBoolean('subtitles', DEFAULT_GAME_SETTINGS.subtitles),
    visualSoundCues: readBoolean(
      'visualSoundCues',
      DEFAULT_GAME_SETTINGS.visualSoundCues,
    ),
  }
}

export function saveGameSettings(
  storage: StorageLike,
  settings: GameSettings,
  key = GAME_SETTINGS_KEY,
): void {
  storage.setItem(key, JSON.stringify(settings))
}

export function adjustMasterVolume(volume: number, direction: -1 | 1): number {
  return Math.min(
    1,
    Math.max(0, Math.round((volume + direction * 0.1) * 10) / 10),
  )
}
