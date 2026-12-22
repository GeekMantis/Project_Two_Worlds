import { describe, expect, it } from 'vitest'
import { addSkillExperience } from './stats'
import { createDefaultWorldState } from './world-state'

describe('skill experience', () => {
  it('accumulates skill experience without changing skill levels', () => {
    const state = createDefaultWorldState()
    const firstAward = addSkillExperience(state, 'coding', 60)
    const changed = addSkillExperience(firstAward, 'coding', 25)

    expect(changed.player.skills.coding).toBeUndefined()
    expect(changed.player.skillExperience.coding).toBe(85)
    expect(state.player.skillExperience.coding).toBeUndefined()
  })

  it('starts tracking experience for a new skill at zero', () => {
    const state = createDefaultWorldState()
    const changed = addSkillExperience(state, 'repair', 10)

    expect(changed.player.skillExperience.repair).toBe(10)
    expect(changed.player.skills.repair).toBeUndefined()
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

  it('rejects experience totals outside the safe integer range', () => {
    const state = createDefaultWorldState()
    state.player.skillExperience.coding = Number.MAX_SAFE_INTEGER

    expect(() => addSkillExperience(state, 'coding', 1)).toThrow(
      'Total skill experience exceeds the safe integer range',
    )
  })
})
