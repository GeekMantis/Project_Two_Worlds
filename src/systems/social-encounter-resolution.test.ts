import { describe, expect, it } from 'vitest'
import encounterContent from '../data/social-encounters.json'
import { deserializeWorldState, serializeWorldState } from './save-state'
import {
  isSocialEncounterContent,
  playSocialEncounterTurn,
  startSocialEncounter,
} from './social-encounter'
import { resolveSocialEncounter } from './social-encounter-resolution'
import { createDefaultWorldState } from './world-state'

if (!isSocialEncounterContent(encounterContent)) {
  throw new Error('Expected valid social encounter fixture')
}

const encounter = encounterContent[0]
if (!encounter) {
  throw new Error('Expected a social encounter fixture')
}

describe('social encounter resolution', () => {
  it('applies the success effects once and persists them in WorldState', () => {
    let encounterState = startSocialEncounter(encounter)
    encounterState = playSocialEncounterTurn(
      encounterState,
      encounter,
      'negotiation',
      { debate: 1 },
    ).state
    encounterState = playSocialEncounterTurn(
      encounterState,
      encounter,
      'negotiation',
      { debate: 1 },
    ).state
    expect(encounterState.outcome).toBe('success')

    const state = createDefaultWorldState()
    state.relationships.mara = { trust: 2, affection: 1, conflict: 2 }
    const resolved = resolveSocialEncounter(state, encounter, encounterState)

    expect(resolved.flags.mara_mediation_resolved).toBe(true)
    expect(resolved.flags.mara_mediation_succeeded).toBe(true)
    expect(resolved.relationships.mara).toEqual({
      trust: 3,
      affection: 1,
      conflict: 1,
    })
    expect(state.flags).toEqual({})
    expect(state.relationships.mara).toEqual({
      trust: 2,
      affection: 1,
      conflict: 2,
    })
    expect(deserializeWorldState(serializeWorldState(resolved))).toEqual(
      resolved,
    )
    expect(() =>
      resolveSocialEncounter(resolved, encounter, encounterState),
    ).toThrow('Social encounter already resolved')
  })

  it('applies failure effects when tension ends the encounter', () => {
    let encounterState = startSocialEncounter(encounter)
    encounterState = playSocialEncounterTurn(
      encounterState,
      encounter,
      'debate',
      { debate: 1 },
    ).state
    encounterState = playSocialEncounterTurn(
      encounterState,
      encounter,
      'debate',
      { debate: 1 },
    ).state
    expect(encounterState.outcome).toBe('failure')

    const state = createDefaultWorldState()
    state.relationships.mara = { trust: 2, affection: 1, conflict: 2 }
    const resolved = resolveSocialEncounter(state, encounter, encounterState)

    expect(resolved.flags.mara_mediation_resolved).toBe(true)
    expect(resolved.flags.mara_mediation_succeeded).toBe(false)
    expect(resolved.relationships.mara).toEqual({
      trust: 1,
      affection: 1,
      conflict: 3,
    })
  })

  it('rejects active, mismatched, and inconsistent encounter states', () => {
    const state = createDefaultWorldState()
    const active = startSocialEncounter(encounter)
    expect(() => resolveSocialEncounter(state, encounter, active)).toThrow(
      'Social encounter must have a valid terminal outcome',
    )
    expect(() =>
      resolveSocialEncounter(state, encounter, {
        ...active,
        encounterId: 'another-encounter',
        outcome: 'success',
        progress: encounter.goalProgress,
        turn: 1,
      }),
    ).toThrow('Social encounter must have a valid terminal outcome')
    expect(() =>
      resolveSocialEncounter(state, encounter, {
        ...active,
        outcome: 'failure',
        turn: 1,
      }),
    ).toThrow('Social encounter must have a valid terminal outcome')
  })
})
