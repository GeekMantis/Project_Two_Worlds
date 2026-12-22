import { describe, expect, it } from 'vitest'
import {
  addSkillExperience,
  EXPERIENCE_PER_SKILL_LEVEL,
  MAX_SKILL_LEVEL,
} from './stats'
import { createDefaultWorldState } from './world-state'

describe('skill progression', () => {
  it('keeps experience below the next-level threshold', () => {
    const state = createDefaultWorldState()
    const changed = addSkillExperience(
      state,
      'coding',
      EXPERIENCE_PER_SKILL_LEVEL - 1,
    )

    expect(changed.player.skills.coding).toBe(0)
    expect(changed.player.skillExperience.coding).toBe(
      EXPERIENCE_PER_SKILL_LEVEL - 1,
    )
    expect(state.player.skills.coding).toBeUndefined()
    expect(state.player.skillExperience.coding).toBeUndefined()
  })

  it('levels up when the experience threshold is reached', () => {
    const state = createDefaultWorldState()
    const nearlyReady = addSkillExperience(
      state,
      'coding',
      EXPERIENCE_PER_SKILL_LEVEL - 1,
    )
    const changed = addSkillExperience(nearlyReady, 'coding', 1)

    expect(changed.player.skills.coding).toBe(1)
    expect(changed.player.skillExperience.coding).toBe(0)
  })

  it('applies excess experience across levels and retains the remainder', () => {
    const state = createDefaultWorldState()
    state.player.skills.coding = 1
    state.player.skillExperience.coding = 25

    const changed = addSkillExperience(state, 'coding', 225)

    expect(changed.player.skills.coding).toBe(3)
    expect(changed.player.skillExperience.coding).toBe(50)
  })

  it('caps skills at level five and discards excess experience', () => {
    const state = createDefaultWorldState()
    state.player.skills.coding = MAX_SKILL_LEVEL - 1
    state.player.skillExperience.coding = 75

    const changed = addSkillExperience(state, 'coding', 125)

    expect(changed.player.skills.coding).toBe(MAX_SKILL_LEVEL)
    expect(changed.player.skillExperience.coding).toBe(0)
    expect(addSkillExperience(changed, 'coding', 100)).toBe(changed)
  })

  it('rejects invalid skill ids and experience amounts', () => {
    const state = createDefaultWorldState()

    expect(() => addSkillExperience(state, ' ', 10)).toThrow(
      'Skill id must not be empty',
    )
    expect(() => addSkillExperience(state, 'coding', 0)).toThrow(
      'Experience amount must be a positive integer',
    )
    expect(() => addSkillExperience(state, 'coding', 1.5)).toThrow(
      'Experience amount must be a positive integer',
    )
  })

  it('rejects invalid current skill levels and experience', () => {
    const invalidLevel = createDefaultWorldState()
    invalidLevel.player.skills.coding = MAX_SKILL_LEVEL + 1
    expect(() => addSkillExperience(invalidLevel, 'coding', 1)).toThrow(
      'Invalid skill level for coding',
    )

    const invalidExperience = createDefaultWorldState()
    invalidExperience.player.skillExperience.coding = -1
    expect(() => addSkillExperience(invalidExperience, 'coding', 1)).toThrow(
      'Invalid skill experience for coding',
    )
  })

  it('rejects experience totals outside the safe integer range', () => {
    const state = createDefaultWorldState()
    state.player.skillExperience.coding = Number.MAX_SAFE_INTEGER - 1

    expect(() => addSkillExperience(state, 'coding', 3)).toThrow(
      'Total skill experience exceeds the safe integer range',
    )
  })
})
