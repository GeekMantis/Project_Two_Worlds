import { describe, expect, it } from 'vitest'
import { calculateMovementVelocity } from './player-movement'

describe('calculateMovementVelocity', () => {
  it('moves on cardinal axes', () => {
    expect(
      calculateMovementVelocity(
        { left: false, right: true, up: false, down: false },
        80,
      ),
    ).toEqual({ x: 80, y: 0 })
  })

  it('normalizes diagonal movement', () => {
    const velocity = calculateMovementVelocity(
      { left: false, right: true, up: true, down: false },
      80,
    )

    expect(velocity.x).toBeCloseTo(56.568, 2)
    expect(velocity.y).toBeCloseTo(-56.568, 2)
  })

  it('returns zero for no input', () => {
    expect(
      calculateMovementVelocity(
        { left: false, right: false, up: false, down: false },
        80,
      ),
    ).toEqual({ x: 0, y: 0 })
  })
})
