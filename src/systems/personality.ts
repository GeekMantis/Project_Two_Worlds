import type { WorldState } from './world-state.ts'

export const PERSONALITY_TRAITS = [
  'direct',
  'diplomatic',
  'analytical',
  'empathic',
  'pragmatic',
  'reckless',
] as const

export type PersonalityTrait = (typeof PERSONALITY_TRAITS)[number]
export type PersonalityState = Record<PersonalityTrait, number>

export const PERSONALITY_SWITCH_MARGIN = 1

export function createDefaultPersonalityState(): PersonalityState {
  return {
    direct: 0,
    diplomatic: 0,
    analytical: 0,
    empathic: 0,
    pragmatic: 0,
    reckless: 0,
  }
}

export function isPersonalityTrait(value: unknown): value is PersonalityTrait {
  return (
    typeof value === 'string' &&
    PERSONALITY_TRAITS.some((trait) => trait === value)
  )
}

export function isPersonalityState(value: unknown): value is PersonalityState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }

  return PERSONALITY_TRAITS.every((trait) => {
    if (!(trait in value)) {
      return false
    }

    const points = value[trait]
    return (
      typeof points === 'number' && Number.isSafeInteger(points) && points >= 0
    )
  })
}

export function applyPersonalityDecision(
  state: WorldState,
  trait: string,
): WorldState {
  if (!isPersonalityTrait(trait)) {
    throw new Error(`Unknown personality trait: ${trait}`)
  }

  if (!isPersonalityState(state.player.personality)) {
    throw new Error('Invalid personality points')
  }

  const points = state.player.personality[trait] + 1
  if (!Number.isSafeInteger(points)) {
    throw new Error(
      `Personality points exceed the safe integer range: ${trait}`,
    )
  }

  const currentFocus = state.player.personalityFocus
  if (currentFocus !== null && !isPersonalityTrait(currentFocus)) {
    throw new Error('Invalid personality focus')
  }

  const focusPoints =
    currentFocus === null ? 0 : state.player.personality[currentFocus]
  const personalityFocus =
    currentFocus === null ||
    trait === currentFocus ||
    points >= focusPoints + PERSONALITY_SWITCH_MARGIN
      ? trait
      : currentFocus

  return {
    ...state,
    player: {
      ...state.player,
      personality: {
        ...state.player.personality,
        [trait]: points,
      },
      personalityFocus,
      recentPersonalityDecision: trait,
    },
  }
}
