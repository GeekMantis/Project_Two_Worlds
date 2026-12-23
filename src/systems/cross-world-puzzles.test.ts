import { describe, expect, it } from 'vitest'
import portalContent from '../data/portals.json'
import {
  completeRealWorldPuzzleAction,
  getCrossWorldPuzzles,
  isCrossWorldPuzzleContent,
} from './cross-world-puzzles'
import {
  isPortalContent,
  returnThroughStablePortal,
  useButterflyPortal,
} from './portals'
import { deserializeWorldState, serializeWorldState } from './save-state'
import { createDefaultWorldState } from './world-state'

describe('paired puzzle and portal consequence', () => {
  it('opens the fantasy door and portal only from the Real World, idempotently', () => {
    const puzzle = getCrossWorldPuzzles()[0]!
    expect(isCrossWorldPuzzleContent([puzzle, puzzle])).toBe(false)
    const initial = createDefaultWorldState()
    expect(() =>
      completeRealWorldPuzzleAction(
        { ...initial, currentWorld: 'asterra' },
        puzzle,
      ),
    ).toThrow()
    const solved = completeRealWorldPuzzleAction(initial, puzzle)
    expect(initial.flags[puzzle.doorFlag]).toBeUndefined()
    expect(solved.flags).toMatchObject({
      [puzzle.actionFlag]: true,
      [puzzle.portalFlag]: true,
      [puzzle.doorFlag]: true,
    })
    expect(solved.puzzles[puzzle.id]).toEqual({
      realActionComplete: true,
      fantasyDoorOpen: true,
    })
    expect(completeRealWorldPuzzleAction(solved, puzzle)).toBe(solved)
  })

  it('applies the authored consequence to both worlds only on successful travel and persists it', () => {
    expect(isPortalContent(portalContent)).toBe(true)
    if (!isPortalContent(portalContent)) throw new Error('Invalid portal')
    const portal = portalContent[0]!
    expect(
      isPortalContent([{ ...portal, consequence: { id: 'bad', worlds: {} } }]),
    ).toBe(false)
    const initial = createDefaultWorldState()
    expect(() => useButterflyPortal(initial, portal)).toThrow()
    expect(initial.worldEvents).toEqual({ 'real-world': {}, asterra: {} })
    const solved = completeRealWorldPuzzleAction(
      initial,
      getCrossWorldPuzzles()[0]!,
    )
    const traveled = useButterflyPortal(solved, portal)
    expect(traveled.flags).toMatchObject({
      old_town_power_disturbed: true,
      archive_magic_disturbed: true,
    })
    expect(traveled.worldEvents).toEqual({
      'real-world': { 'mirror-relay-disturbance': 2 },
      asterra: { 'mirror-relay-disturbance': 3 },
    })
    expect(deserializeWorldState(serializeWorldState(traveled))).toEqual(
      traveled,
    )
    const returned = returnThroughStablePortal(traveled)
    expect(returned.currentWorld).toBe('real-world')
    expect(returned.realWorldTime.period).toBe('evening')
    expect(returned.worldEvents).toEqual(traveled.worldEvents)
    expect(() => returnThroughStablePortal(returned)).toThrow()
  })

  it('migrates older saves and rejects malformed new state', () => {
    const legacy = JSON.parse(serializeWorldState(createDefaultWorldState()))
    delete legacy.companions
    delete legacy.puzzles
    delete legacy.worldEvents
    const restored = deserializeWorldState(JSON.stringify(legacy))
    expect(restored.companions).toEqual({})
    expect(restored.puzzles).toEqual({})
    expect(restored.worldEvents).toEqual({ 'real-world': {}, asterra: {} })
    expect(() =>
      deserializeWorldState(
        JSON.stringify({
          ...legacy,
          puzzles: {
            bad: { realActionComplete: false, fantasyDoorOpen: true },
          },
        }),
      ),
    ).toThrow()
    expect(() =>
      deserializeWorldState(
        JSON.stringify({
          ...legacy,
          worldEvents: { 'real-world': { bad: -1 }, asterra: {} },
        }),
      ),
    ).toThrow()
  })
})
