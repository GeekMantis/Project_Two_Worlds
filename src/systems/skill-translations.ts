import translationContent from '../data/skill-translations.json'
import { REAL_WORLD_SKILLS, type SkillTranslation } from '../types/content.ts'
import type { CombatAbility } from './combat.ts'
import { loadJsonContent } from './content-loader.ts'
import { MAX_SKILL_LEVEL } from './stats.ts'

const DEFAULT_TRANSLATIONS_URL = new URL(
  '../data/skill-translations.json',
  import.meta.url,
).href

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isUnlock(value: unknown): boolean {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    Number.isSafeInteger(value.minimumSkillLevel) &&
    (value.minimumSkillLevel as number) >= 1 &&
    (value.minimumSkillLevel as number) <= MAX_SKILL_LEVEL &&
    (value.kind === 'damage' || value.kind === 'heal') &&
    (value.target === 'enemy' ||
      value.target === 'ally' ||
      value.target === 'self') &&
    Number.isSafeInteger(value.power) &&
    (value.power as number) > 0 &&
    Number.isSafeInteger(value.manaCost) &&
    (value.manaCost as number) >= 0 &&
    ((value.kind === 'damage' && value.target === 'enemy') ||
      (value.kind === 'heal' && value.target !== 'enemy'))
  )
}

function isTranslation(value: unknown): value is SkillTranslation {
  return (
    isRecord(value) &&
    REAL_WORLD_SKILLS.some((skill) => skill === value.realWorldSkill) &&
    isNonEmptyString(value.fantasyAbility) &&
    isNonEmptyString(value.sharedPrinciple) &&
    Array.isArray(value.unlocks) &&
    value.unlocks.length > 0 &&
    value.unlocks.every(isUnlock)
  )
}

export function isSkillTranslationContent(
  value: unknown,
): value is SkillTranslation[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isTranslation)
  ) {
    return false
  }

  const skillIds = new Set<string>()
  const abilityIds = new Set<string>()
  return value.every((translation) => {
    if (skillIds.has(translation.realWorldSkill)) return false
    skillIds.add(translation.realWorldSkill)
    return translation.unlocks.every((ability) => {
      if (abilityIds.has(ability.id)) return false
      abilityIds.add(ability.id)
      return true
    })
  })
}

export function loadSkillTranslations(
  url = DEFAULT_TRANSLATIONS_URL,
): Promise<SkillTranslation[]> {
  return loadJsonContent(url, isSkillTranslationContent)
}

export function getSkillTranslations(): SkillTranslation[] {
  if (!isSkillTranslationContent(translationContent)) {
    throw new Error('Invalid skill translation content')
  }
  return translationContent
}

export function getUnlockedAbilities(
  skillLevels: Record<string, number>,
  translations = getSkillTranslations(),
): CombatAbility[] {
  for (const [skillId, level] of Object.entries(skillLevels)) {
    if (
      !skillId.trim() ||
      !Number.isSafeInteger(level) ||
      level < 0 ||
      level > MAX_SKILL_LEVEL
    ) {
      throw new Error(`Invalid skill level for ${skillId}`)
    }
  }

  return translations.flatMap((translation) => {
    const level = skillLevels[translation.realWorldSkill] ?? 0
    return translation.unlocks
      .filter((ability) => level >= ability.minimumSkillLevel)
      .map(({ id, name, kind, target, power, manaCost }) => ({
        id,
        name,
        kind,
        target,
        power,
        manaCost,
      }))
  })
}
