import { afterEach, describe, expect, it, vi } from 'vitest'
import investigationContent from '../data/investigation.json'
import type { InvestigationGraph } from '../types/content'
import {
  collectInvestigationClue,
  concludeInvestigation,
  isInvestigationGraph,
  loadInvestigationGraph,
} from './investigation'
import { createDefaultWorldState } from './world-state'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function getInvestigationFixture(): InvestigationGraph {
  if (!isInvestigationGraph(investigationContent)) {
    throw new Error('Expected valid investigation fixture')
  }
  return investigationContent
}

describe('investigation graph content', () => {
  it('validates and loads the authored clue graph', async () => {
    expect(isInvestigationGraph(investigationContent)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => investigationContent,
      }),
    )

    await expect(
      loadInvestigationGraph('/investigation.json'),
    ).resolves.toEqual(investigationContent)
  })

  it('rejects duplicate IDs and links to unknown hypotheses', () => {
    const graph = investigationContent
    const clue = graph.clues[0]
    const hypothesis = graph.hypotheses[0]
    if (!clue || !hypothesis) throw new Error('Expected investigation fixture')

    expect(
      isInvestigationGraph({
        ...graph,
        clues: [clue, { ...clue }],
      }),
    ).toBe(false)
    expect(
      isInvestigationGraph({
        ...graph,
        clues: [{ ...clue, supportsHypotheses: ['unknown-hypothesis'] }],
      }),
    ).toBe(false)
    expect(
      isInvestigationGraph({
        ...graph,
        hypotheses: [hypothesis, { ...hypothesis }],
      }),
    ).toBe(false)
  })
})

describe('investigation outcomes', () => {
  it('collects a clue once and links it to a supported conclusion', () => {
    const state = createDefaultWorldState()
    const graph = getInvestigationFixture()
    const collected = collectInvestigationClue(
      state,
      graph,
      'duplicated-terminal-log',
    )

    expect(collected.collected).toBe(true)
    expect(collected.state.clues).toEqual(['duplicated-terminal-log'])
    expect(state.clues).toEqual([])
    expect(
      collectInvestigationClue(
        collected.state,
        graph,
        'duplicated-terminal-log',
      ).collected,
    ).toBe(false)

    const concluded = concludeInvestigation(
      collected.state,
      graph,
      'echo-maps-magical-signals',
    )
    expect(concluded.outcome).toBe('supported')
    expect(concluded.state.flags.echo_origin_hypothesis_supported).toBe(true)
    expect(concluded.state.flags.echo_origin_hypothesis_bad_lead).toBe(false)
    expect(concluded.state.relationships.mara?.trust).toBe(1)
  })

  it('stores an unsupported hypothesis as a bad lead', () => {
    const state = {
      ...createDefaultWorldState(),
      relationships: {
        mara: { trust: 2, affection: 0, conflict: 0 },
      },
    }
    const concluded = concludeInvestigation(
      state,
      getInvestigationFixture(),
      'echo-maps-magical-signals',
    )

    expect(concluded.outcome).toBe('bad-lead')
    expect(concluded.state.flags.echo_origin_hypothesis_supported).toBe(false)
    expect(concluded.state.flags.echo_origin_hypothesis_bad_lead).toBe(true)
    expect(concluded.state.relationships.mara?.trust).toBe(1)
  })

  it('rejects unavailable or unknown clues and hypotheses', () => {
    const state = {
      ...createDefaultWorldState(),
      currentWorld: 'asterra' as const,
    }

    expect(() =>
      collectInvestigationClue(
        state,
        getInvestigationFixture(),
        'duplicated-terminal-log',
      ),
    ).toThrow('Clue is unavailable in the current world')
    expect(() =>
      collectInvestigationClue(
        createDefaultWorldState(),
        getInvestigationFixture(),
        'unknown-clue',
      ),
    ).toThrow('Unknown investigation clue')
    expect(() =>
      concludeInvestigation(
        createDefaultWorldState(),
        getInvestigationFixture(),
        'unknown-hypothesis',
      ),
    ).toThrow('Unknown investigation hypothesis')
  })
})
