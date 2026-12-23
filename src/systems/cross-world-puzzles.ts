import puzzleContent from '../data/cross-world-puzzles.json'
import { loadJsonContent } from './content-loader.ts'
import { setWorldStateFlag, type WorldState } from './world-state.ts'

export interface CrossWorldPuzzleDefinition {
  id: string
  name: string
  realAction: string
  fantasyDoor: string
  actionFlag: string
  portalFlag: string
  doorFlag: string
}

export interface CrossWorldPuzzleState {
  realActionComplete: boolean
  fantasyDoorOpen: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

export function isCrossWorldPuzzleContent(
  value: unknown,
): value is CrossWorldPuzzleDefinition[] {
  if (!Array.isArray(value) || value.length === 0) return false
  const ids = new Set<string>()
  return value.every((entry) => {
    if (
      !isRecord(entry) ||
      !isText(entry.id) ||
      ids.has(entry.id) ||
      ![
        'name',
        'realAction',
        'fantasyDoor',
        'actionFlag',
        'portalFlag',
        'doorFlag',
      ].every((key) => isText(entry[key]))
    )
      return false
    ids.add(entry.id)
    return true
  })
}

export function isCrossWorldPuzzleStates(
  value: unknown,
): value is Record<string, CrossWorldPuzzleState> {
  return (
    isRecord(value) &&
    Object.entries(value).every(
      ([id, puzzle]) =>
        isText(id) &&
        isRecord(puzzle) &&
        typeof puzzle.realActionComplete === 'boolean' &&
        typeof puzzle.fantasyDoorOpen === 'boolean' &&
        (!puzzle.fantasyDoorOpen || puzzle.realActionComplete),
    )
  )
}

export function getCrossWorldPuzzles(): CrossWorldPuzzleDefinition[] {
  if (!isCrossWorldPuzzleContent(puzzleContent))
    throw new Error('Invalid puzzle content')
  return puzzleContent
}

export function loadCrossWorldPuzzles(
  url = new URL('../data/cross-world-puzzles.json', import.meta.url).href,
): Promise<CrossWorldPuzzleDefinition[]> {
  return loadJsonContent(url, isCrossWorldPuzzleContent)
}

export function completeRealWorldPuzzleAction(
  state: WorldState,
  puzzle: CrossWorldPuzzleDefinition,
): WorldState {
  if (!isCrossWorldPuzzleContent([puzzle]))
    throw new Error('Invalid puzzle content')
  if (state.currentWorld !== 'real-world')
    throw new Error('Puzzle action requires the Real World')
  if (state.puzzles[puzzle.id]?.realActionComplete) return state
  let next = setWorldStateFlag(state, puzzle.actionFlag, true)
  next = setWorldStateFlag(next, puzzle.portalFlag, true)
  next = setWorldStateFlag(next, puzzle.doorFlag, true)
  return {
    ...next,
    puzzles: {
      ...next.puzzles,
      [puzzle.id]: {
        realActionComplete: true,
        fantasyDoorOpen: true,
      },
    },
  }
}
