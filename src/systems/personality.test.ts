import { describe, expect, it } from 'vitest'
import {
  createDefaultPersonalityState,
  isPersonalityState,
  isPersonalityTrait,
} from './personality'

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
})
