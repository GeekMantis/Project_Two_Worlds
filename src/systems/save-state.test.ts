import { describe, expect, it } from 'vitest'
import { applyPersonalityDecision } from './personality'
import {
  deserializeWorldState,
  loadWorldState,
  SAVE_KEY,
  saveWorldState,
  serializeWorldState,
} from './save-state'
import { applyCharacterCreation, createDefaultWorldState } from './world-state'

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

  it('persists schedule and economy data and defaults it for older saves', () => {
    const state = createDefaultWorldState()
    state.workShiftResponses.push({
      week: 1,
      jobId: 'cafe-assistant',
      shiftId: 'tuesday-afternoon',
      response: 'accepted',
    })
    state.economy.balance = 75
    state.economy.ledger.push({
      id: JSON.stringify(['wages', 'cafe-assistant', 1]),
      type: 'wages',
      day: 7,
      jobId: 'cafe-assistant',
      week: 1,
      amount: 75,
    })
    state.shopStock['old-town-general'] = { 'repair-kit': 1 }
    state.relationships.mara = { trust: 4, affection: 2, conflict: 1 }

    const restored = deserializeWorldState(serializeWorldState(state))
    expect(restored.workShiftResponses).toEqual(state.workShiftResponses)
    expect(restored.economy).toEqual(state.economy)
    expect(restored.shopStock).toEqual(state.shopStock)
    expect(restored.relationships).toEqual(state.relationships)

    const legacyState = JSON.parse(serializeWorldState(state)) as Record<
      string,
      unknown
    >
    delete legacyState.workShiftResponses
    delete legacyState.economy
    delete legacyState.shopStock
    legacyState.relationships = { mara: 4 }
    const restoredLegacyState = deserializeWorldState(
      JSON.stringify(legacyState),
    )
    expect(restoredLegacyState.workShiftResponses).toEqual([])
    expect(restoredLegacyState.economy).toEqual({ balance: 0, ledger: [] })
    expect(restoredLegacyState.shopStock).toEqual({})
    expect(restoredLegacyState.relationships).toEqual({
      mara: { trust: 4, affection: 0, conflict: 0 },
    })
  })

  it('persists personality decisions and established focus', () => {
    const initial = applyCharacterCreation(
      createDefaultWorldState(),
      'student',
      'direct',
      { coding: 1 },
    )
    const state = applyPersonalityDecision(initial, 'diplomatic')
    const restored = deserializeWorldState(serializeWorldState(state))

    expect(restored.player.personality.diplomatic).toBe(1)
    expect(restored.player.personalityFocus).toBe('direct')
    expect(restored.player.recentPersonalityDecision).toBe('diplomatic')
  })

  it('adds empty skill experience when loading a save from before progression', () => {
    const state = applyCharacterCreation(
      createDefaultWorldState(),
      'student',
      'analytical',
      { coding: 1 },
    )
    const legacyPlayer = { skills: state.player.skills }
    const legacyState = { ...state, player: legacyPlayer }

    expect(
      deserializeWorldState(JSON.stringify(legacyState)).player.skillExperience,
    ).toEqual({})
    expect(
      deserializeWorldState(JSON.stringify(legacyState)).player.personality
        .analytical,
    ).toBe(1)
    expect(
      deserializeWorldState(JSON.stringify(legacyState)).player
        .personalityFocus,
    ).toBe('analytical')
    expect(
      deserializeWorldState(JSON.stringify(legacyState)).player
        .recentPersonalityDecision,
    ).toBeNull()
  })

  it('rejects invalid saved personality points', () => {
    const state = createDefaultWorldState()
    state.player.personality.direct = -1

    expect(() => deserializeWorldState(serializeWorldState(state))).toThrow(
      'Invalid saved WorldState',
    )
  })

  it('rejects invalid saved state', () => {
    expect(() => deserializeWorldState('{"currentWorld":"unknown"}')).toThrow(
      'Invalid saved WorldState',
    )
  })

  it('rejects invalid economy data in a save', () => {
    const state = createDefaultWorldState()
    state.economy.balance = -1

    expect(() => deserializeWorldState(serializeWorldState(state))).toThrow(
      'Invalid saved WorldState',
    )
  })

  it('rejects malformed shop transaction entries in a save', () => {
    const state = createDefaultWorldState()
    state.economy.ledger.push({
      id: 'invalid-purchase',
      type: 'purchase',
      day: 1,
      shopId: 'old-town-general',
      itemId: 'repair-kit',
      quantity: 1,
      amount: 120,
    })

    expect(() => deserializeWorldState(serializeWorldState(state))).toThrow(
      'Invalid saved WorldState',
    )
  })

  it('rejects invalid saved inventory quantities', () => {
    const state = createDefaultWorldState()
    state.inventory['repair-kit'] = -1

    expect(() => deserializeWorldState(serializeWorldState(state))).toThrow(
      'Invalid saved WorldState',
    )
  })

  it('rejects invalid saved relationship metrics', () => {
    const state = createDefaultWorldState()
    state.relationships.mara = { trust: -1, affection: 0, conflict: 0 }

    expect(() => deserializeWorldState(serializeWorldState(state))).toThrow(
      'Invalid saved WorldState',
    )
  })

  it('rejects invalid saved shop stock quantities', () => {
    const state = createDefaultWorldState()
    state.shopStock['old-town-general'] = { 'repair-kit': -1 }

    expect(() => deserializeWorldState(serializeWorldState(state))).toThrow(
      'Invalid saved WorldState',
    )
  })
})
