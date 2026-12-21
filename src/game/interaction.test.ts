import { describe, expect, it } from 'vitest'
import { isInteractionInRange } from './interaction'

describe('isInteractionInRange', () => {
  it('detects a nearby interaction target', () => {
    expect(isInteractionInRange({ x: 64, y: 48 }, { x: 48, y: 48 }, 24)).toBe(
      true,
    )
  })

  it('rejects an out-of-range target', () => {
    expect(isInteractionInRange({ x: 160, y: 96 }, { x: 48, y: 48 }, 24)).toBe(
      false,
    )
  })
})
