import type { WorldState } from './world-state.ts'

export const MAX_SKILL_LEVEL = 5
export const EXPERIENCE_PER_SKILL_LEVEL = 100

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
  const currentLevel = state.player.skills[normalizedSkillId] ?? 0

  if (!Number.isSafeInteger(currentExperience) || currentExperience < 0) {
    throw new Error(`Invalid skill experience for ${normalizedSkillId}`)
  }

  if (
    !Number.isInteger(currentLevel) ||
    currentLevel < 0 ||
    currentLevel > MAX_SKILL_LEVEL
  ) {
    throw new Error(`Invalid skill level for ${normalizedSkillId}`)
  }

  if (currentLevel === MAX_SKILL_LEVEL) {
    return state
  }

  const totalExperience = currentExperience + amount
  if (!Number.isSafeInteger(totalExperience)) {
    throw new Error('Total skill experience exceeds the safe integer range')
  }

  const levelsGained = Math.floor(totalExperience / EXPERIENCE_PER_SKILL_LEVEL)
  const level = Math.min(MAX_SKILL_LEVEL, currentLevel + levelsGained)
  const experience =
    level === MAX_SKILL_LEVEL ? 0 : totalExperience % EXPERIENCE_PER_SKILL_LEVEL

  return {
    ...state,
    player: {
      ...state.player,
      skills: {
        ...state.player.skills,
        [normalizedSkillId]: level,
      },
      skillExperience: {
        ...state.player.skillExperience,
        [normalizedSkillId]: experience,
      },
    },
  }
}
