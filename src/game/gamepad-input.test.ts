import { describe, expect, it } from 'vitest'
import { getGamepadMovementInput } from './gamepad-input'

describe('getGamepadMovementInput', () => {
  it('creates movement input outside the dead zone', () => {
    expect(getGamepadMovementInput(-0.8, 0.6)).toEqual({
      left: true,
      right: false,
      up: false,
      down: true,
    })
  })

  it('ignores small axis noise', () => {
    expect(getGamepadMovementInput(0.1, -0.1)).toEqual({
      left: false,
      right: false,
      up: false,
      down: false,
    })
  })
})
