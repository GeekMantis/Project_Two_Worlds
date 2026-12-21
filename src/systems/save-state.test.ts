import { describe, expect, it } from 'vitest'
import {
  deserializeWorldState,
  loadWorldState,
  SAVE_KEY,
  saveWorldState,
  serializeWorldState,
} from './save-state'
import { createDefaultWorldState } from './world-state'

function createMemoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  }
}

describe('save state', () => {
  it('serializes and restores a WorldState', () => {
    const state = createDefaultWorldState()
    const restored = deserializeWorldState(serializeWorldState(state))

    expect(restored).toEqual(state)
  })

  it('saves and loads from storage', () => {
    const storage = createMemoryStorage()
    const state = createDefaultWorldState()

    saveWorldState(storage, state)

    expect(storage.getItem(SAVE_KEY)).not.toBeNull()
    expect(loadWorldState(storage)).toEqual(state)
  })

  it('rejects invalid saved state', () => {
    expect(() => deserializeWorldState('{"currentWorld":"unknown"}')).toThrow(
      'Invalid saved WorldState',
    )
  })
})
