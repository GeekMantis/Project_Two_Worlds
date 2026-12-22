export const PERSONALITY_TRAITS = [
  'direct',
  'diplomatic',
  'analytical',
  'empathic',
  'pragmatic',
  'reckless',
] as const

export type PersonalityTrait = (typeof PERSONALITY_TRAITS)[number]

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

export interface DialogueChoice {
  id: string
  text: string
  nextNodeId?: string
  requirements?: DialogueRequirement[]
  consequences?: DialogueConsequence[]
}

export type DialogueRequirement =
  | { type: 'flag'; flagId: string; value: boolean }
  | { type: 'skill'; skillId: string; minimumLevel: number }
  | { type: 'trait'; trait: PersonalityTrait; minimumPoints: number }

export type DialogueConsequence =
  | { type: 'set-flag'; flagId: string; value: boolean }
  | { type: 'change-inventory'; itemId: string; change: number }
  | { type: 'change-relationship'; npcId: string; change: number }
  | { type: 'personality-decision'; trait: PersonalityTrait }
  | { type: 'skill-experience'; skillId: string; amount: number }

export interface DialogueNode {
  id: string
  speaker: string
  text: string
  choices: DialogueChoice[]
}

export interface Dialogue {
  id: string
  startNodeId: string
  nodes: DialogueNode[]
}
