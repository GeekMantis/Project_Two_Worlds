import { describe, expect, it } from 'vitest'
import type { CharacterBackground } from '../types/content'
import {
  findBackground,
  getNextBackgroundIndex,
  STARTING_TRAITS,
} from './character-selection'

const backgrounds: CharacterBackground[] = [
  {
    id: 'student',
    name: 'Student',
    startingSkills: { coding: 1 },
    startingRelationship: 'Professor',
    fantasyEcho: 'Rune theory',
  },
  {
    id: 'mechanic',
    name: 'Mechanic',
    startingSkills: { repair: 2 },
    startingRelationship: 'Mentor',
    fantasyEcho: 'Rune forging',
  },
]

describe('character selection', () => {
  it('finds a background by id', () => {
    expect(findBackground(backgrounds, 'mechanic')?.name).toBe('Mechanic')
  })

  it('wraps background navigation', () => {
    expect(getNextBackgroundIndex(0, -1, 2)).toBe(1)
    expect(getNextBackgroundIndex(1, 1, 2)).toBe(0)
  })

  it('offers three starting traits', () => {
    expect(STARTING_TRAITS.map((trait) => trait.id)).toEqual([
      'direct',
      'diplomatic',
      'analytical',
    ])
  })
})
