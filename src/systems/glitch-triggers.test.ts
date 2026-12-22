import { afterEach, describe, expect, it, vi } from 'vitest'
import glitchContent from '../data/glitches.json'
import type { GlitchDefinition } from '../types/content.ts'
import {
  evaluateGlitchTriggers,
  isGlitchContent,
  loadGlitches,
} from './glitch-triggers'
import { deserializeWorldState, serializeWorldState } from './save-state'
import { createDefaultWorldState } from './world-state'

function getGlitchFixtures(): GlitchDefinition[] {
  if (!isGlitchContent(glitchContent)) {
    throw new Error('Expected valid glitch fixture')
  }
  return glitchContent
}

const glitches = getGlitchFixtures()

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('glitch content', () => {
  it('validates and loads the authored glitch definitions', async () => {
    expect(isGlitchContent(glitches)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => glitches,
      }),
    )

    await expect(loadGlitches('/glitches.json')).resolves.toEqual(glitches)
  })

  it('rejects duplicate IDs and malformed trigger conditions', () => {
    const glitch = glitches[0]
    if (!glitch) throw new Error('Expected glitch fixture')

    expect(isGlitchContent([glitch, { ...glitch }])).toBe(false)
    expect(
      isGlitchContent([
        {
          ...glitch,
          trigger: { ...glitch.trigger, minimumDay: 0 },
        },
      ]),
    ).toBe(false)
    expect(
      isGlitchContent([
        {
          ...glitch,
          trigger: {
            ...glitch.trigger,
            requiredFlags: { orientation_complete: 'yes' },
          },
        },
      ]),
    ).toBe(false)
  })
})

describe('glitch triggers', () => {
  it('waits for world, day, and flag requirements and triggers once', () => {
    const definitions = glitches.filter(
      (glitch) => glitch.id === 'observer-duplicate-files',
    )
    const state = createDefaultWorldState()
    state.realWorldTime.day = 2

    expect(evaluateGlitchTriggers(state, definitions).triggered).toEqual([])
    state.flags.orientation_complete = true

    const triggered = evaluateGlitchTriggers(state, definitions)
    expect(triggered.triggered).toEqual([
      {
        id: 'observer-duplicate-files',
        phase: 'observer',
        world: 'real-world',
      },
    ])
    expect(
      triggered.state.flags['echo_glitch_triggered_observer-duplicate-files'],
    ).toBe(true)
    expect(
      state.flags['echo_glitch_triggered_observer-duplicate-files'],
    ).toBeUndefined()
    expect(
      evaluateGlitchTriggers(triggered.state, definitions).triggered,
    ).toEqual([])
    const restored = deserializeWorldState(serializeWorldState(triggered.state))
    expect(evaluateGlitchTriggers(restored, definitions).triggered).toEqual([])
  })

  it('can trigger multiple eligible events and respects the current world', () => {
    const state = createDefaultWorldState()
    state.realWorldTime.day = 4
    state.flags.orientation_complete = true
    state.flags.mara_arc_resolved = true

    const realWorldResult = evaluateGlitchTriggers(state, glitches)
    expect(realWorldResult.triggered.map((glitch) => glitch.id)).toEqual([
      'observer-signal-flicker',
      'observer-duplicate-files',
      'usurper-corrupted-cameras',
    ])

    const asterraState = {
      ...state,
      currentWorld: 'asterra' as const,
      realWorldTime: { day: 5, period: 'morning' as const },
      clues: ['mirror-rune'],
      flags: {
        ...state.flags,
        mara_mediation_resolved: true,
      },
    }
    expect(
      evaluateGlitchTriggers(asterraState, glitches).triggered.map(
        (glitch) => glitch.id,
      ),
    ).toEqual(['architect-rune-corruption'])
  })

  it('waits until every required clue has been discovered', () => {
    const glitch = glitches[0]
    if (!glitch) throw new Error('Expected glitch fixture')

    const clueGatedDefinitions = [
      {
        ...glitch,
        trigger: {
          ...glitch.trigger,
          requiredClues: ['duplicated-file-evidence'],
        },
      },
    ]
    const state = createDefaultWorldState()
    state.realWorldTime.day = 2
    state.flags.orientation_complete = true

    expect(
      evaluateGlitchTriggers(state, clueGatedDefinitions).triggered,
    ).toEqual([])
    state.clues.push('duplicated-file-evidence')
    expect(
      evaluateGlitchTriggers(state, clueGatedDefinitions).triggered,
    ).toHaveLength(1)
  })

  it('rejects malformed state and glitch definitions', () => {
    const state = createDefaultWorldState()
    state.realWorldTime.day = 0
    expect(() => evaluateGlitchTriggers(state, glitches)).toThrow(
      'Invalid WorldState for glitch trigger evaluation',
    )
    expect(() => evaluateGlitchTriggers(createDefaultWorldState(), [])).toThrow(
      'Invalid glitch definitions',
    )
  })
})
