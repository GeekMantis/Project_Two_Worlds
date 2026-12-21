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
    expect(changed.relationships.neighbor).toBe(2)
  })

  it('stores character creation choices', () => {
    const changed = applyCharacterCreation(
      createDefaultWorldState(),
      'mechanic',
      'analytical',
    )

    expect(changed.character).toEqual({
      backgroundId: 'mechanic',
      startingTrait: 'analytical',
    })
  })
})
