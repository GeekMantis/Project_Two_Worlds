import { afterEach, describe, expect, it, vi } from 'vitest'
import investigationContent from '../data/investigation.json'
import { isInvestigationGraph, loadInvestigationGraph } from './investigation'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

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
