import { describe, expect, it } from 'vitest'
import {
  changeWorldStateInventory,
  createDefaultWorldState,
  setWorldStateFlag,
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
})
