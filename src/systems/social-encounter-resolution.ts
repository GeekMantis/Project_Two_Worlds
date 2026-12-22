import type {
  SocialEncounterDefinition,
  SocialEncounterOutcomeEffects,
} from '../types/content.ts'
import { RELATIONSHIP_DIMENSIONS } from '../types/content.ts'
import { changeRelationship } from './relationships.ts'
import {
  isSocialEncounterContent,
  type SocialEncounterState,
} from './social-encounter.ts'
import { setWorldStateFlag, type WorldState } from './world-state.ts'

function isNonnegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isTerminalState(
  state: SocialEncounterState,
  definition: SocialEncounterDefinition,
): boolean {
  if (
    typeof state !== 'object' ||
    state === null ||
    Array.isArray(state) ||
    state.encounterId !== definition.id ||
    !isNonnegativeSafeInteger(state.progress) ||
    !isNonnegativeSafeInteger(state.tension) ||
    !isNonnegativeSafeInteger(state.turn) ||
    state.turn === 0 ||
    state.turn > definition.maxTurns
  ) {
    return false
  }

  if (state.outcome === 'success') {
    return state.progress >= definition.goalProgress
  }

  return (
    state.outcome === 'failure' &&
    state.progress < definition.goalProgress &&
    (state.tension >= definition.maxTension ||
      state.turn >= definition.maxTurns)
  )
}

function applyOutcomeEffects(
  state: WorldState,
  npcId: string,
  effects: SocialEncounterOutcomeEffects,
): WorldState {
  let updated = state

  for (const [flagId, value] of Object.entries(effects.flags)) {
    updated = setWorldStateFlag(updated, flagId, value)
  }

  for (const dimension of RELATIONSHIP_DIMENSIONS) {
    const change = effects.relationships[dimension]
    if (change !== undefined) {
      updated = changeRelationship(updated, npcId, change, dimension)
    }
  }

  return updated
}

export function resolveSocialEncounter(
  state: WorldState,
  definition: SocialEncounterDefinition,
  encounterState: SocialEncounterState,
): WorldState {
  if (!isSocialEncounterContent([definition])) {
    throw new Error('Invalid social encounter definition')
  }
  if (!isTerminalState(encounterState, definition)) {
    throw new Error('Social encounter must have a valid terminal outcome')
  }

  const completionFlag = definition.resolution.completionFlag
  if (state.flags[completionFlag] === true) {
    throw new Error(`Social encounter already resolved: ${definition.id}`)
  }

  const outcomeEffects =
    encounterState.outcome === 'success'
      ? definition.resolution.success
      : definition.resolution.failure
  const updated = applyOutcomeEffects(state, definition.npcId, outcomeEffects)

  return setWorldStateFlag(updated, completionFlag, true)
}
