import { describe, expect, it } from 'vitest'
import {
  applyCharacterCreation,
  applyCrossWorldEffect,
  changeWorldStateInventory,
  createDefaultWorldState,
  setWorldStateFlag,
  travelToWorld,
} from './world-state'

describe('WorldState', () => {
  it('creates an independent default state', () => {
    const state = createDefaultWorldState()

    expect(state.currentWorld).toBe('real-world')
    expect(state.realWorldTime.day).toBe(1)
    expect(state.flags).toEqual({})
    expect(state.shopStock).toEqual({})
    expect(state.economy).toEqual({ balance: 0, ledger: [] })
    expect(state.workShiftResponses).toEqual([])
    expect(state.player.personality).toEqual({
      direct: 0,
      diplomatic: 0,
      analytical: 0,
      empathic: 0,
      pragmatic: 0,
      reckless: 0,
    })
    expect(state.player.personalityFocus).toBeNull()
    expect(state.player.recentPersonalityDecision).toBeNull()
  })

  it('sets world flags without mutating the original state', () => {
    const state = createDefaultWorldState()
    const changed = setWorldStateFlag(state, 'portal_open', true)

    expect(changed.flags.portal_open).toBe(true)
    expect(state.flags.portal_open).toBeUndefined()
  })

  it('adds and removes inventory quantities without going negative', () => {
    const state = createDefaultWorldState()
    const added = changeWorldStateInventory(state, 'repair-kit', 2)
    const removed = changeWorldStateInventory(added, 'repair-kit', -5)

    expect(added.inventory['repair-kit']).toBe(2)
    expect(removed.inventory['repair-kit']).toBe(0)
  })

  it('rejects invalid inventory changes', () => {
    const state = createDefaultWorldState()
    expect(() => changeWorldStateInventory(state, '', 1)).toThrow(
      'Inventory item id must not be empty',
    )
    expect(() =>
      changeWorldStateInventory(state, 'repair-kit', Number.NaN),
    ).toThrow('Inventory change must be a safe integer')
    state.inventory['repair-kit'] = Number.MAX_SAFE_INTEGER
    expect(() => changeWorldStateInventory(state, 'repair-kit', 1)).toThrow(
      'Inventory quantity exceeds the safe integer range',
    )
  })

  it('travels between worlds without changing the other state', () => {
    const state = createDefaultWorldState()
    const changed = travelToWorld(state, 'asterra')

    expect(changed.currentWorld).toBe('asterra')
    expect(changed.realWorldTime).toEqual(state.realWorldTime)
  })

  it('applies JSON-shaped cross-world consequences together', () => {
    const changed = applyCrossWorldEffect(createDefaultWorldState(), {
      targetWorld: 'asterra',
      flag: { id: 'camera_repaired', value: true },
      inventory: { itemId: 'processor', change: 1 },
      relationship: { npcId: 'neighbor', change: 2 },
    })

    expect(changed.currentWorld).toBe('asterra')
    expect(changed.flags.camera_repaired).toBe(true)
    expect(changed.inventory.processor).toBe(1)
    expect(changed.relationships.neighbor).toEqual({
      trust: 2,
      affection: 0,
      conflict: 0,
    })
  })

  it('stores character creation choices', () => {
    const changed = applyCharacterCreation(
      createDefaultWorldState(),
      'mechanic',
      'analytical',
      { repair: 2, fitness: 1 },
    )

    expect(changed.character).toEqual({
      backgroundId: 'mechanic',
      startingTrait: 'analytical',
    })
    expect(changed.player.skills).toEqual({ repair: 2, fitness: 1 })
    expect(changed.player.skillExperience).toEqual({ repair: 0, fitness: 0 })
    expect(changed.player.personality.analytical).toBe(1)
    expect(changed.player.personalityFocus).toBe('analytical')
    expect(changed.player.recentPersonalityDecision).toBeNull()
  })

  it('preserves existing player progress when applying character choices', () => {
    const state = createDefaultWorldState()
    state.player.skills.cooking = 1
    state.player.skillExperience.cooking = 20
    state.player.personality.pragmatic = 2

    const changed = applyCharacterCreation(state, 'student', 'direct', {
      coding: 1,
    })

    expect(changed.player.skills).toEqual({ cooking: 1, coding: 1 })
    expect(changed.player.skillExperience).toEqual({
      cooking: 20,
      coding: 0,
    })
    expect(changed.player.personality.pragmatic).toBe(2)
    expect(changed.player.personality.direct).toBe(1)
    expect(changed.player.personalityFocus).toBe('direct')
  })
})
