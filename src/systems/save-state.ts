import type { WorldState } from './world-state.ts'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const SAVE_KEY = 'project-two-worlds-save'

export function serializeWorldState(state: WorldState): string {
  return JSON.stringify(state)
}

export function deserializeWorldState(serialized: string): WorldState {
  const value: unknown = JSON.parse(serialized)

  if (
    typeof value !== 'object' ||
    value === null ||
    !('currentWorld' in value) ||
    (value.currentWorld !== 'real-world' && value.currentWorld !== 'asterra') ||
    !('realWorldTime' in value) ||
    typeof value.realWorldTime !== 'object' ||
    value.realWorldTime === null ||
    !('player' in value) ||
    !('inventory' in value) ||
    !('relationships' in value) ||
    !('clues' in value) ||
    !('flags' in value)
  ) {
    throw new Error('Invalid saved WorldState')
  }

  return value as WorldState
}

export function saveWorldState(
  storage: StorageLike,
  state: WorldState,
  key = SAVE_KEY,
): void {
  storage.setItem(key, serializeWorldState(state))
}

export function loadWorldState(
  storage: StorageLike,
  key = SAVE_KEY,
): WorldState | null {
  const serialized = storage.getItem(key)
  return serialized ? deserializeWorldState(serialized) : null
}
