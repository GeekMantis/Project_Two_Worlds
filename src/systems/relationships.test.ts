import { describe, expect, it } from 'vitest'
import { changeRelationship, getRelationshipState } from './relationships'
import { createDefaultWorldState } from './world-state'

describe('relationship state', () => {
  it('tracks trust, affection, and conflict independently', () => {
    const state = createDefaultWorldState()
    const trusting = changeRelationship(state, 'mara', 3)
    const closer = changeRelationship(trusting, 'mara', 2, 'affection')
    const conflicted = changeRelationship(closer, 'mara', 1, 'conflict')

    expect(getRelationshipState(state, 'mara')).toEqual({
      trust: 0,
      affection: 0,
      conflict: 0,
    })
    expect(conflicted.relationships.mara).toEqual({
      trust: 3,
      affection: 2,
      conflict: 1,
    })
    expect(state.relationships).toEqual({})
  })

  it('clamps reduced metrics at zero', () => {
    const state = createDefaultWorldState()
    const changed = changeRelationship(state, 'mara', -2, 'conflict')

    expect(changed.relationships.mara?.conflict).toBe(0)
  })

  it('rejects invalid identifiers, changes, and overflowing metrics', () => {
    const state = createDefaultWorldState()

    expect(() => changeRelationship(state, '  ', 1)).toThrow(
      'Relationship NPC id must not be empty',
    )
    expect(() => changeRelationship(state, 'mara', Number.NaN)).toThrow(
      'Relationship change must be a safe integer',
    )
    state.relationships.mara = {
      trust: Number.MAX_SAFE_INTEGER,
      affection: 0,
      conflict: 0,
    }
    expect(() => changeRelationship(state, 'mara', 1)).toThrow(
      'Relationship value exceeds the safe integer range',
    )
  })
})
