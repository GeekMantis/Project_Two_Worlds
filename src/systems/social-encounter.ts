import type {
  RealWorldSkill,
  SocialEncounterApproach,
  SocialEncounterDefinition,
  SocialEncounterOutcomeEffects,
  SocialEncounterResolution,
} from '../types/content.ts'
import { REAL_WORLD_SKILLS, RELATIONSHIP_DIMENSIONS } from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'

const DEFAULT_SOCIAL_ENCOUNTERS_URL = new URL(
  '../data/social-encounters.json',
  import.meta.url,
).href

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isNonnegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

function isRealWorldSkill(value: unknown): value is RealWorldSkill {
  return (
    typeof value === 'string' &&
    REAL_WORLD_SKILLS.some((skill) => skill === value)
  )
}

function isStringList(value: unknown): value is string[] {
  if (!Array.isArray(value) || !value.every(isNonEmptyString)) return false
  return new Set(value).size === value.length
}

function isSocialEncounterOutcomeEffects(
  value: unknown,
): value is SocialEncounterOutcomeEffects {
  if (
    !isRecord(value) ||
    !isRecord(value.flags) ||
    !isRecord(value.relationships)
  ) {
    return false
  }

  const flags = Object.entries(value.flags)
  const relationships = Object.entries(value.relationships)
  return (
    flags.every(
      ([flagId, enabled]) =>
        isNonEmptyString(flagId) && typeof enabled === 'boolean',
    ) &&
    relationships.every(
      ([dimension, change]) =>
        RELATIONSHIP_DIMENSIONS.some((known) => known === dimension) &&
        isSafeInteger(change),
    ) &&
    flags.length + relationships.length > 0
  )
}

function isSocialEncounterResolution(
  value: unknown,
): value is SocialEncounterResolution {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.completionFlag) ||
    !isSocialEncounterOutcomeEffects(value.success) ||
    !isSocialEncounterOutcomeEffects(value.failure)
  ) {
    return false
  }

  const success = value.success
  const failure = value.failure
  return (
    !Object.prototype.hasOwnProperty.call(
      success.flags,
      value.completionFlag,
    ) &&
    !Object.prototype.hasOwnProperty.call(failure.flags, value.completionFlag)
  )
}

function isSocialEncounterApproach(
  value: unknown,
): value is SocialEncounterApproach {
  if (!isRecord(value)) return false

  const strongAgainst = value.strongAgainst
  const weakAgainst = value.weakAgainst
  if (
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !isRealWorldSkill(value.skillId) ||
    !isNonnegativeSafeInteger(value.minimumLevel) ||
    !isNonnegativeSafeInteger(value.progress) ||
    value.progress === 0 ||
    !isSafeInteger(value.tensionChange) ||
    !isStringList(strongAgainst) ||
    !isStringList(weakAgainst)
  ) {
    return false
  }
  return !strongAgainst.some((tag) => weakAgainst.includes(tag))
}

function isSocialEncounter(value: unknown): value is SocialEncounterDefinition {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !isNonEmptyString(value.npcId) ||
    !isStringList(value.situationTags) ||
    value.situationTags.length === 0 ||
    !isNonnegativeSafeInteger(value.startingTension) ||
    !isNonnegativeSafeInteger(value.maxTension) ||
    value.maxTension === 0 ||
    value.startingTension >= value.maxTension ||
    !isNonnegativeSafeInteger(value.goalProgress) ||
    value.goalProgress === 0 ||
    !isNonnegativeSafeInteger(value.maxTurns) ||
    value.maxTurns === 0 ||
    !isNonnegativeSafeInteger(value.pressurePerTurn) ||
    !isNonnegativeSafeInteger(value.failureTension) ||
    value.failureTension === 0 ||
    !isSocialEncounterResolution(value.resolution) ||
    !Array.isArray(value.approaches) ||
    value.approaches.length === 0 ||
    !value.approaches.every(isSocialEncounterApproach)
  ) {
    return false
  }

  const approachIds = new Set<string>()
  return value.approaches.every((approach: SocialEncounterApproach) => {
    if (approachIds.has(approach.id)) return false
    approachIds.add(approach.id)
    return true
  })
}

export function isSocialEncounterContent(
  value: unknown,
): value is SocialEncounterDefinition[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isSocialEncounter)
  ) {
    return false
  }

  const encounterIds = new Set<string>()
  const completionFlags = new Set<string>()
  return value.every((encounter: SocialEncounterDefinition) => {
    if (
      encounterIds.has(encounter.id) ||
      completionFlags.has(encounter.resolution.completionFlag)
    ) {
      return false
    }
    encounterIds.add(encounter.id)
    completionFlags.add(encounter.resolution.completionFlag)
    return true
  })
}

export function loadSocialEncounters(
  url = DEFAULT_SOCIAL_ENCOUNTERS_URL,
): Promise<SocialEncounterDefinition[]> {
  return loadJsonContent(url, isSocialEncounterContent)
}

export type SocialEncounterOutcome = 'active' | 'success' | 'failure'
export type SocialMatchup = 'strong' | 'weak' | 'neutral'

export interface SocialEncounterState {
  encounterId: string
  progress: number
  tension: number
  turn: number
  outcome: SocialEncounterOutcome
}

export interface SocialEncounterTurnResult {
  state: SocialEncounterState
  approachSucceeded: boolean
  matchup: SocialMatchup
}

function validateDefinition(definition: SocialEncounterDefinition): void {
  if (!isSocialEncounter(definition)) {
    throw new Error('Invalid social encounter definition')
  }
}

export function startSocialEncounter(
  definition: SocialEncounterDefinition,
): SocialEncounterState {
  validateDefinition(definition)
  return {
    encounterId: definition.id,
    progress: 0,
    tension: definition.startingTension,
    turn: 0,
    outcome: 'active',
  }
}

function validateEncounterState(
  state: SocialEncounterState,
  definition: SocialEncounterDefinition,
): void {
  if (
    state.encounterId !== definition.id ||
    !isNonnegativeSafeInteger(state.progress) ||
    !isNonnegativeSafeInteger(state.tension) ||
    !isNonnegativeSafeInteger(state.turn) ||
    state.turn >= definition.maxTurns ||
    state.progress >= definition.goalProgress ||
    state.tension >= definition.maxTension ||
    state.outcome !== 'active'
  ) {
    throw new Error('Invalid or completed social encounter state')
  }
}

export function playSocialEncounterTurn(
  state: SocialEncounterState,
  definition: SocialEncounterDefinition,
  approachId: string,
  playerSkills: Record<string, number>,
): SocialEncounterTurnResult {
  validateDefinition(definition)
  validateEncounterState(state, definition)

  const approach = definition.approaches.find(
    (candidate) => candidate.id === approachId,
  )
  if (!approach) {
    throw new Error(`Unknown social encounter approach: ${approachId}`)
  }

  const skillLevel = playerSkills[approach.skillId] ?? 0
  if (!isNonnegativeSafeInteger(skillLevel)) {
    throw new Error(`Invalid social encounter skill: ${approach.skillId}`)
  }
  const approachSucceeded = skillLevel >= approach.minimumLevel
  const strong = approach.strongAgainst.some((tag) =>
    definition.situationTags.includes(tag),
  )
  const weak = approach.weakAgainst.some((tag) =>
    definition.situationTags.includes(tag),
  )
  const matchup: SocialMatchup =
    strong && !weak ? 'strong' : weak && !strong ? 'weak' : 'neutral'
  const matchupAdjustment = Number(strong) - Number(weak)
  const progressGain = approachSucceeded
    ? Math.max(0, approach.progress + matchupAdjustment)
    : 0
  const nextProgress = state.progress + progressGain
  const tensionChange =
    definition.pressurePerTurn +
    (approachSucceeded ? approach.tensionChange : definition.failureTension) -
    matchupAdjustment
  const rawTension = state.tension + tensionChange
  const nextTurn = state.turn + 1

  if (
    !Number.isSafeInteger(nextProgress) ||
    !Number.isSafeInteger(rawTension) ||
    !Number.isSafeInteger(nextTurn)
  ) {
    throw new Error('Social encounter state exceeds the safe integer range')
  }

  const tension = Math.max(0, rawTension)
  const outcome: SocialEncounterOutcome =
    nextProgress >= definition.goalProgress
      ? 'success'
      : tension >= definition.maxTension || nextTurn >= definition.maxTurns
        ? 'failure'
        : 'active'

  return {
    state: {
      encounterId: state.encounterId,
      progress: nextProgress,
      tension,
      turn: nextTurn,
      outcome,
    },
    approachSucceeded,
    matchup,
  }
}
