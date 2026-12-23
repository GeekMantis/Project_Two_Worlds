import { describe, expect, it, vi } from 'vitest'
import content from '../data/companions.json'
import {
  getCompanionDefinitions,
  initializeCompanions,
  isCompanionContent,
  joinCompanion,
  reactCompanion,
} from './companions'
import {
  completeRealWorldPuzzleAction,
  getCrossWorldPuzzles,
} from './cross-world-puzzles'
import { deserializeWorldState, serializeWorldState } from './save-state'
import { createDefaultWorldState } from './world-state'

describe('authored companions', () => {
  const definition = getCompanionDefinitions()[0]!
  const puzzle = getCrossWorldPuzzles()[0]!

  it('validates content and rolls each trait once per playthrough', () => {
    expect(isCompanionContent(content)).toBe(true)
    expect(isCompanionContent([{ ...definition, traitRules: [] }])).toBe(false)
    const random = vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(0.999)
    const state = initializeCompanions(
      createDefaultWorldState(),
      [definition],
      random,
    )
    expect(state.companions.mara?.traits).toEqual({
      approach: 'cautious',
      outlook: 'idealistic',
    })
    const restored = deserializeWorldState(serializeWorldState(state))
    expect(initializeCompanions(restored, [definition], random)).toEqual(state)
    expect(random).toHaveBeenCalledTimes(2)
    expect(() =>
      initializeCompanions(createDefaultWorldState(), [definition], () => 1),
    ).toThrow()
  })

  it('requires the need and trust, and applies the rolled support rules', () => {
    const state = initializeCompanions(
      createDefaultWorldState(),
      [definition],
      () => 0,
    )
    expect(() => joinCompanion(state, definition)).toThrow()
    const ready = completeRealWorldPuzzleAction(state, puzzle)
    const lowTrust = {
      ...ready,
      companions: { mara: { ...ready.companions.mara!, trust: 0 } },
    }
    expect(() => joinCompanion(lowTrust, definition)).toThrow()
    const joined = joinCompanion(ready, definition)
    const supported = reactCompanion(joined, definition, 'support')
    expect(supported.companions.mara).toMatchObject({
      status: 'party',
      loyalty: 67,
      trust: 45,
    })
    expect(joined.companions.mara?.loyalty).toBe(60)
  })

  it('leaves on a broken promise or repeated safety failures and can recover', () => {
    const initial = initializeCompanions(
      createDefaultWorldState(),
      [definition],
      () => 0,
    )
    const joined = joinCompanion(
      completeRealWorldPuzzleAction(initial, puzzle),
      definition,
    )
    const failed = reactCompanion(joined, definition, 'safety-failure')
    expect(failed.companions.mara?.status).toBe('party')
    const left = reactCompanion(failed, definition, 'safety-failure')
    expect(left.companions.mara?.status).toBe('left')
    expect(() => joinCompanion(left, definition)).toThrow()
    const restored = deserializeWorldState(serializeWorldState(left))
    const recovered = reactCompanion(restored, definition, 'make-amends')
    const rejoined = joinCompanion(recovered, definition)
    expect(rejoined.companions.mara).toMatchObject({
      status: 'party',
      safetyFailures: 0,
      recoveryReady: false,
    })
    expect(
      reactCompanion(rejoined, definition, 'broken-promise').companions.mara
        ?.status,
    ).toBe('left')
  })
})
