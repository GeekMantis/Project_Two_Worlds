import type { StorageLike } from '../systems/save-state.ts'

export interface GameSettings {
  masterVolume: number
}

export const GAME_SETTINGS_KEY = 'project-two-worlds-settings'

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  masterVolume: 1,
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
    value.masterVolume > 1
  ) {
    throw new Error('Invalid saved game settings')
  }

  return { masterVolume: value.masterVolume }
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
