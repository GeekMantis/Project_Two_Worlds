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
