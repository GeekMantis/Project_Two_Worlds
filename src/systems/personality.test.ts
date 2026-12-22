import { describe, expect, it } from 'vitest'
import {
  applyPersonalityDecision,
  createDefaultPersonalityState,
  isPersonalityState,
  isPersonalityTrait,
} from './personality'
import { applyCharacterCreation, createDefaultWorldState } from './world-state'

describe('personality state', () => {
  it('initializes each core trait at zero points', () => {
    expect(createDefaultPersonalityState()).toEqual({
      direct: 0,
      diplomatic: 0,
      analytical: 0,
      empathic: 0,
      pragmatic: 0,
      reckless: 0,
    })
  })

  it('recognizes only defined personality traits', () => {
    expect(isPersonalityTrait('analytical')).toBe(true)
    expect(isPersonalityTrait('curious')).toBe(false)
  })

  it('accepts complete nonnegative integer trait points', () => {
    expect(isPersonalityState(createDefaultPersonalityState())).toBe(true)
    expect(
      isPersonalityState({
        ...createDefaultPersonalityState(),
        direct: -1,
      }),
    ).toBe(false)
    expect(isPersonalityState({ direct: 1 })).toBe(false)
  })

  it('records decision points and keeps the current focus on a tie', () => {
    const initial = applyCharacterCreation(
      createDefaultWorldState(),
      'student',
      'direct',
      { coding: 1 },
    )
    const firstDecision = applyPersonalityDecision(initial, 'diplomatic')

    expect(firstDecision.player.personality.diplomatic).toBe(1)
    expect(firstDecision.player.personalityFocus).toBe('direct')
    expect(firstDecision.player.recentPersonalityDecision).toBe('diplomatic')
    expect(initial.player.personality.diplomatic).toBe(0)

    const secondDecision = applyPersonalityDecision(firstDecision, 'diplomatic')
    expect(secondDecision.player.personality.diplomatic).toBe(2)
    expect(secondDecision.player.personalityFocus).toBe('diplomatic')
  })

  it('rejects unknown traits and overflowing point totals', () => {
    const state = applyCharacterCreation(
      createDefaultWorldState(),
      'student',
      'direct',
      { coding: 1 },
    )
    state.player.personality.analytical = Number.MAX_SAFE_INTEGER

    expect(() => applyPersonalityDecision(state, 'curious')).toThrow(
      'Unknown personality trait: curious',
    )
    expect(() => applyPersonalityDecision(state, 'analytical')).toThrow(
      'Personality points exceed the safe integer range: analytical',
    )
  })
})
