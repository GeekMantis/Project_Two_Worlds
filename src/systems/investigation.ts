import type {
  InvestigationClue,
  InvestigationGraph,
  InvestigationHypothesis,
  InvestigationOutcome,
} from '../types/content.ts'
import { RELATIONSHIP_DIMENSIONS } from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import { changeRelationship } from './relationships.ts'
import { setWorldStateFlag, type WorldState } from './world-state.ts'

const DEFAULT_INVESTIGATION_URL = new URL(
  '../data/investigation.json',
  import.meta.url,
).href
const WORLDS = ['real-world', 'asterra'] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isUniqueStringList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(isNonEmptyString) &&
    new Set(value).size === value.length
  )
}

function isInvestigationRelationship(
  value: unknown,
): value is NonNullable<InvestigationOutcome['successRelationship']> {
  return (
    isRecord(value) &&
    isNonEmptyString(value.npcId) &&
    RELATIONSHIP_DIMENSIONS.some(
      (dimension) => dimension === value.dimension,
    ) &&
    typeof value.change === 'number' &&
    Number.isSafeInteger(value.change)
  )
}

function isInvestigationClue(value: unknown): value is InvestigationClue {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.title) &&
    isNonEmptyString(value.description) &&
    WORLDS.some((world) => world === value.world) &&
    isUniqueStringList(value.supportsHypotheses) &&
    value.supportsHypotheses.length > 0
  )
}

function isInvestigationClueList(value: unknown): value is InvestigationClue[] {
  return (
    Array.isArray(value) && value.length > 0 && value.every(isInvestigationClue)
  )
}

function isInvestigationHypothesis(
  value: unknown,
): value is InvestigationHypothesis {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.description) ||
    !isRecord(value.outcome)
  ) {
    return false
  }

  const outcome = value.outcome
  if (
    !isNonEmptyString(outcome.successFlag) ||
    !isNonEmptyString(outcome.badLeadFlag)
  ) {
    return false
  }
  if (outcome.successFlag === outcome.badLeadFlag) return false

  return (
    (outcome.successRelationship === undefined ||
      isInvestigationRelationship(outcome.successRelationship)) &&
    (outcome.badLeadRelationship === undefined ||
      isInvestigationRelationship(outcome.badLeadRelationship))
  )
}

function isInvestigationHypothesisList(
  value: unknown,
): value is InvestigationHypothesis[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(isInvestigationHypothesis)
  )
}

export function isInvestigationGraph(
  value: unknown,
): value is InvestigationGraph {
  if (!isRecord(value) || !isNonEmptyString(value.id)) {
    return false
  }

  const clues = value.clues
  const hypotheses = value.hypotheses
  if (
    !isInvestigationClueList(clues) ||
    !isInvestigationHypothesisList(hypotheses)
  ) {
    return false
  }

  const clueIds = clues.map((clue) => clue.id)
  const hypothesisIds = hypotheses.map((hypothesis) => hypothesis.id)
  const knownHypotheses = new Set(hypothesisIds)

  return (
    new Set(clueIds).size === clueIds.length &&
    new Set(hypothesisIds).size === hypothesisIds.length &&
    clues.every((clue) =>
      clue.supportsHypotheses.every((hypothesisId) =>
        knownHypotheses.has(hypothesisId),
      ),
    ) &&
    hypothesisIds.every((hypothesisId) =>
      clues.some((clue) => clue.supportsHypotheses.includes(hypothesisId)),
    )
  )
}

export function loadInvestigationGraph(
  url = DEFAULT_INVESTIGATION_URL,
): Promise<InvestigationGraph> {
  return loadJsonContent(url, isInvestigationGraph)
}

export interface InvestigationCollectionResult {
  state: WorldState
  collected: boolean
}

export function collectInvestigationClue(
  state: WorldState,
  graph: InvestigationGraph,
  clueId: string,
): InvestigationCollectionResult {
  if (!isInvestigationGraph(graph)) {
    throw new Error('Invalid investigation graph')
  }

  const clue = graph.clues.find((candidate) => candidate.id === clueId)
  if (!clue) throw new Error(`Unknown investigation clue: ${clueId}`)
  if (state.currentWorld !== clue.world) {
    throw new Error(`Clue is unavailable in the current world: ${clueId}`)
  }
  if (state.clues.includes(clueId)) {
    return { state, collected: false }
  }

  return {
    state: {
      ...state,
      clues: [...state.clues, clueId],
    },
    collected: true,
  }
}

export interface InvestigationConclusionResult {
  state: WorldState
  outcome: 'supported' | 'bad-lead'
}

export function concludeInvestigation(
  state: WorldState,
  graph: InvestigationGraph,
  hypothesisId: string,
): InvestigationConclusionResult {
  if (!isInvestigationGraph(graph)) {
    throw new Error('Invalid investigation graph')
  }

  const hypothesis = graph.hypotheses.find(
    (candidate) => candidate.id === hypothesisId,
  )
  if (!hypothesis) {
    throw new Error(`Unknown investigation hypothesis: ${hypothesisId}`)
  }

  const supported = graph.clues.some(
    (clue) =>
      state.clues.includes(clue.id) &&
      clue.supportsHypotheses.includes(hypothesisId),
  )
  const outcome = supported ? 'supported' : 'bad-lead'
  const outcomeConfig = hypothesis.outcome
  let nextState = setWorldStateFlag(state, outcomeConfig.successFlag, supported)
  nextState = setWorldStateFlag(
    nextState,
    outcomeConfig.badLeadFlag,
    !supported,
  )

  const relationship = supported
    ? outcomeConfig.successRelationship
    : outcomeConfig.badLeadRelationship
  if (relationship) {
    nextState = changeRelationship(
      nextState,
      relationship.npcId,
      relationship.change,
      relationship.dimension,
    )
  }

  return { state: nextState, outcome }
}
