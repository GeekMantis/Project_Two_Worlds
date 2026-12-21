import { describe, expect, it } from 'vitest'
import { calculateIntegerScale } from './pixel-scaling'

describe('calculateIntegerScale', () => {
  it('uses the largest whole-number scale that fits', () => {
    expect(calculateIntegerScale(1920, 1080)).toBe(6)
  })

  it('never scales below one', () => {
    expect(calculateIntegerScale(300, 160)).toBe(1)
  })
})
