export type RealWorldSkill =
  'coding' | 'cooking' | 'repair' | 'fitness' | 'debate' | 'investigation'

export interface SkillTranslation {
  realWorldSkill: RealWorldSkill
  fantasyAbility: string
  sharedPrinciple: string
}

export interface CharacterBackground {
  id: 'student' | 'mechanic' | 'nurse'
  name: string
  startingSkills: Partial<Record<RealWorldSkill, number>>
  startingRelationship: string
  fantasyEcho: string
}
