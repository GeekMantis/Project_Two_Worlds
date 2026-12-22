import { afterEach, describe, expect, it, vi } from 'vitest'
import encounterContent from '../data/social-encounters.json'
import {
  isSocialEncounterContent,
  loadSocialEncounters,
  playSocialEncounterTurn,
  startSocialEncounter,
} from './social-encounter'

if (!isSocialEncounterContent(encounterContent)) {
  throw new Error('Expected valid social encounter fixture')
}

const encounter = encounterContent[0]
if (!encounter) {
  throw new Error('Expected a social encounter fixture')
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('social encounter content', () => {
  it('validates and loads the authored encounter content', async () => {
    expect(isSocialEncounterContent(encounterContent)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => encounterContent,
      }),
    )

    await expect(
      loadSocialEncounters('/social-encounters.json'),
    ).resolves.toEqual(encounterContent)
  })

  it('rejects duplicate encounters, approaches, and overlapping matchup tags', () => {
    expect(
      isSocialEncounterContent([encounter, { ...encounter, id: encounter.id }]),
    ).toBe(false)
    expect(
      isSocialEncounterContent([
        encounter,
        {
          ...encounter,
          id: 'another-encounter',
        },
      ]),
    ).toBe(false)
    expect(
      isSocialEncounterContent([
        {
          ...encounter,
          approaches: [encounter.approaches[0], { ...encounter.approaches[0] }],
        },
      ]),
    ).toBe(false)

    const negotiation = encounter.approaches[0]
    expect(
      isSocialEncounterContent([
        {
          ...encounter,
          approaches: [
            {
              ...negotiation,
              weakAgainst: [...negotiation.weakAgainst, 'misunderstanding'],
            },
          ],
        },
      ]),
    ).toBe(false)

    expect(
      isSocialEncounterContent([
        {
          ...encounter,
          resolution: {
            ...encounter.resolution,
            success: {
              ...encounter.resolution.success,
              relationships: { reputation: 1 },
            },
          },
        },
      ]),
    ).toBe(false)
  })
})

describe('social encounter turns', () => {
  it('applies a strong approach bonus and returns a new state', () => {
    const state = startSocialEncounter(encounter)
    const result = playSocialEncounterTurn(state, encounter, 'negotiation', {
      debate: 1,
    })

    expect(result).toEqual({
      state: {
        encounterId: encounter.id,
        progress: 2,
        tension: 0,
        turn: 1,
        outcome: 'active',
      },
      approachSucceeded: true,
      matchup: 'strong',
    })
    expect(state).toEqual({
      encounterId: encounter.id,
      progress: 0,
      tension: 1,
      turn: 0,
      outcome: 'active',
    })
  })

  it('makes a weak approach add tension and fail at the tension limit', () => {
    let state = startSocialEncounter(encounter)

    const firstTurn = playSocialEncounterTurn(state, encounter, 'debate', {
      debate: 1,
    })
    expect(firstTurn.matchup).toBe('weak')
    expect(firstTurn.state.tension).toBe(3)
    state = firstTurn.state

    const secondTurn = playSocialEncounterTurn(state, encounter, 'debate', {
      debate: 1,
    })
    expect(secondTurn.state.outcome).toBe('failure')
  })

  it('fails when the turn limit is reached before the progress goal', () => {
    const shortEncounter = {
      ...encounter,
      maxTension: 10,
      maxTurns: 1,
      pressurePerTurn: 0,
    }
    const state = startSocialEncounter(shortEncounter)
    const result = playSocialEncounterTurn(state, shortEncounter, 'deception', {
      coding: 1,
    })

    expect(result.state.progress).toBeLessThan(shortEncounter.goalProgress)
    expect(result.state.tension).toBeLessThan(shortEncounter.maxTension)
    expect(result.state.outcome).toBe('failure')
  })

  it('fails a skill check and succeeds when progress reaches the goal', () => {
    const state = startSocialEncounter(encounter)
    const failedCheck = playSocialEncounterTurn(
      state,
      encounter,
      'negotiation',
      {},
    )
    expect(failedCheck.approachSucceeded).toBe(false)
    expect(failedCheck.state.progress).toBe(0)

    const first = playSocialEncounterTurn(state, encounter, 'negotiation', {
      debate: 1,
    })
    const second = playSocialEncounterTurn(
      first.state,
      encounter,
      'negotiation',
      { debate: 1 },
    )
    expect(second.state.outcome).toBe('success')
  })

  it('rejects unknown approaches, invalid skills, and turns after completion', () => {
    const state = startSocialEncounter(encounter)
    expect(() =>
      playSocialEncounterTurn(state, encounter, 'unknown', {}),
    ).toThrow('Unknown social encounter approach')
    expect(() =>
      playSocialEncounterTurn(state, encounter, 'negotiation', { debate: -1 }),
    ).toThrow('Invalid social encounter skill')

    const first = playSocialEncounterTurn(state, encounter, 'negotiation', {
      debate: 1,
    })
    const second = playSocialEncounterTurn(
      first.state,
      encounter,
      'negotiation',
      { debate: 1 },
    )
    expect(() =>
      playSocialEncounterTurn(second.state, encounter, 'negotiation', {
        debate: 1,
      }),
    ).toThrow('Invalid or completed social encounter state')
  })
})
