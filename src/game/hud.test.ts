import { describe, expect, it } from 'vitest'
import {
  applyCharacterCreation,
  createDefaultWorldState,
} from '../systems/world-state'
import { formatHudText } from './hud'

describe('demo HUD', () => {
  it('shows world time, character identity, and sorted starting skill levels', () => {
    const state = applyCharacterCreation(
      createDefaultWorldState(),
      'student',
      'direct',
      { debate: 1, investigation: 1, coding: 1 },
    )

    expect(formatHudText(state)).toBe(
      'REAL WORLD · DAY 1 · MORNING\nSTUDENT · DIRECT\nSKILLS COD 1  DEB 1  INV 1',
    )
  })

  it('wraps long skill lists and handles an uncreated character', () => {
    const state = createDefaultWorldState()
    state.player.skills = {
      coding: 1,
      cooking: 2,
      debate: 0,
      fitness: 0,
    }

    expect(formatHudText(state)).toBe(
      'REAL WORLD · DAY 1 · MORNING\nNO CHARACTER · NO FOCUS\nSKILLS COD 1  COO 2  DEB 0\n       FIT 0',
    )
  })
})
