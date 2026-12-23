import { describe, expect, it } from 'vitest'
import translationContent from '../data/skill-translations.json'
import {
  getUnlockedAbilities,
  isSkillTranslationContent,
} from './skill-translations'

describe('skill translations', () => {
  it('unlocks authored fantasy abilities at their real-world skill levels', () => {
    expect(isSkillTranslationContent(translationContent)).toBe(true)
    expect(getUnlockedAbilities({ coding: 0, cooking: 1 })).toEqual([
      {
        id: 'field-tonic',
        name: 'Field Tonic',
        kind: 'heal',
        target: 'ally',
        power: 8,
        manaCost: 2,
      },
    ])
    expect(
      getUnlockedAbilities({ coding: 3 }).map((ability) => ability.id),
    ).toEqual(['sequence-bolt', 'rune-burst'])
  })

  it('rejects duplicate unlocked abilities and out-of-range skill levels', () => {
    const [first] = translationContent
    expect(
      isSkillTranslationContent([
        first,
        { ...first, realWorldSkill: 'repair' },
      ]),
    ).toBe(false)
    expect(() => getUnlockedAbilities({ coding: 6 })).toThrow(
      'Invalid skill level',
    )
  })
})
