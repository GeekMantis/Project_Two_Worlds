import type { WorldState } from './world-state.ts'

export function addSkillExperience(
  state: WorldState,
  skillId: string,
  amount: number,
): WorldState {
  const normalizedSkillId = skillId.trim()
  if (!normalizedSkillId) {
    throw new Error('Skill id must not be empty')
  }

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error('Experience amount must be a positive integer')
  }

  const currentExperience = state.player.skillExperience[normalizedSkillId] ?? 0

  if (!Number.isSafeInteger(currentExperience) || currentExperience < 0) {
    throw new Error(`Invalid skill experience for ${normalizedSkillId}`)
  }

  const totalExperience = currentExperience + amount
  if (!Number.isSafeInteger(totalExperience)) {
    throw new Error('Total skill experience exceeds the safe integer range')
  }

  return {
    ...state,
    player: {
      ...state.player,
      skillExperience: {
        ...state.player.skillExperience,
        [normalizedSkillId]: totalExperience,
      },
    },
  }
}
