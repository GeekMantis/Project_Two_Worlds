export const PERSONALITY_TRAITS = [
  'direct',
  'diplomatic',
  'analytical',
  'empathic',
  'pragmatic',
  'reckless',
] as const

export type PersonalityTrait = (typeof PERSONALITY_TRAITS)[number]

export const REAL_WORLD_SKILLS = [
  'coding',
  'cooking',
  'repair',
  'fitness',
  'debate',
  'investigation',
] as const

export type RealWorldSkill = (typeof REAL_WORLD_SKILLS)[number]

export const WORK_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

export type WorkDay = (typeof WORK_DAYS)[number]
export type WorkPeriod = 'morning' | 'afternoon' | 'evening' | 'night'

export interface WorkShift {
  id: string
  day: WorkDay
  period: WorkPeriod
}

export interface JobDefinition {
  id: string
  name: string
  wagePerShift: number
  weeklyShifts: WorkShift[]
}

export type WorkShiftResponseValue = 'accepted' | 'declined'

export interface WorkShiftResponse {
  week: number
  jobId: string
  shiftId: string
  response: WorkShiftResponseValue
}

export interface SocialEncounterApproach {
  id: string
  name: string
  skillId: RealWorldSkill
  minimumLevel: number
  progress: number
  tensionChange: number
  strongAgainst: string[]
  weakAgainst: string[]
}

export interface SocialEncounterDefinition {
  id: string
  name: string
  npcId: string
  situationTags: string[]
  startingTension: number
  maxTension: number
  goalProgress: number
  maxTurns: number
  pressurePerTurn: number
  failureTension: number
  approaches: SocialEncounterApproach[]
  resolution: SocialEncounterResolution
}

export interface SocialEncounterOutcomeEffects {
  flags: Record<string, boolean>
  relationships: Partial<Record<RelationshipDimension, number>>
}

export interface SocialEncounterResolution {
  completionFlag: string
  success: SocialEncounterOutcomeEffects
  failure: SocialEncounterOutcomeEffects
}

export const ECHO_PHASES = ['observer', 'usurper', 'architect'] as const

export type EchoPhase = (typeof ECHO_PHASES)[number]

export interface GlitchTriggerCondition {
  minimumDay: number
  requiredFlags: Record<string, boolean>
  requiredClues: string[]
}

export interface GlitchDefinition {
  id: string
  phase: EchoPhase
  world: 'real-world' | 'asterra'
  trigger: GlitchTriggerCondition
}

export interface InvestigationClue {
  id: string
  title: string
  description: string
  world: 'real-world' | 'asterra'
  supportsHypotheses: string[]
}

export interface InvestigationHypothesis {
  id: string
  description: string
  outcome: InvestigationOutcome
}

export interface InvestigationOutcomeRelationship {
  npcId: string
  dimension: RelationshipDimension
  change: number
}

export interface InvestigationOutcome {
  successFlag: string
  badLeadFlag: string
  successRelationship?: InvestigationOutcomeRelationship
  badLeadRelationship?: InvestigationOutcomeRelationship
}

export interface InvestigationGraph {
  id: string
  clues: InvestigationClue[]
  hypotheses: InvestigationHypothesis[]
}

export interface ButterflyPortalDefinition {
  id: string
  name: string
  sourceWorld: 'real-world' | 'asterra'
  destinationWorld: 'real-world' | 'asterra'
  minimumDay: number
  requiredFlags: Record<string, boolean>
  realWorldTimeCost: number
  chargeCost: number
  consequence?: {
    id: string
    worlds: Record<
      'real-world' | 'asterra',
      { flag: string; eventPriority: number }
    >
  }
}

export interface EconomyConfig {
  rentAmount: number
  firstRentDay: number
  rentIntervalDays: number
}

export type EconomyLedgerEntry =
  | {
      id: string
      type: 'wages'
      day: number
      jobId: string
      week: number
      amount: number
    }
  | {
      id: string
      type: 'rent'
      day: number
      dueDay: number
      amount: number
    }
  | {
      id: string
      type: 'purchase' | 'sale'
      day: number
      shopId: string
      itemId: string
      quantity: number
      amount: number
    }

export interface EconomyState {
  balance: number
  ledger: EconomyLedgerEntry[]
}

export const RELATIONSHIP_DIMENSIONS = [
  'trust',
  'affection',
  'conflict',
] as const

export type RelationshipDimension = (typeof RELATIONSHIP_DIMENSIONS)[number]

export interface RelationshipState {
  trust: number
  affection: number
  conflict: number
}

export const ITEM_CATEGORIES = [
  'material',
  'tool',
  'consumable',
  'quest',
] as const

export type ItemCategory = (typeof ITEM_CATEGORIES)[number]

export interface ItemDefinition {
  id: string
  name: string
  description: string
  category: ItemCategory
}

export interface CraftingIngredient {
  itemId: string
  quantity: number
}

export interface CraftingRecipe {
  id: string
  name: string
  description: string
  ingredients: CraftingIngredient[]
  toolItemId?: string
  skillRequirement?: {
    skillId: string
    minimumLevel: number
  }
  output: CraftingIngredient
}

export interface ShopInventoryEntry {
  itemId: string
  stock: number
  buyPrice: number
  sellPrice: number
}

export interface ShopDefinition {
  id: string
  name: string
  inventory: ShopInventoryEntry[]
}

export interface SkillTranslation {
  realWorldSkill: RealWorldSkill
  fantasyAbility: string
  sharedPrinciple: string
  unlocks: {
    id: string
    name: string
    minimumSkillLevel: number
    kind: 'damage' | 'heal'
    target: 'enemy' | 'ally' | 'self'
    power: number
    manaCost: number
  }[]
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
  | {
      type: 'relationship'
      npcId: string
      dimension: RelationshipDimension
      minimumValue: number
    }
  | { type: 'day'; minimumDay: number }

export type DialogueConsequence =
  | { type: 'set-flag'; flagId: string; value: boolean }
  | { type: 'change-inventory'; itemId: string; change: number }
  | {
      type: 'change-relationship'
      npcId: string
      change: number
      dimension?: RelationshipDimension
    }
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
