import type {
  InvestigationClue,
  InvestigationGraph,
  InvestigationHypothesis,
} from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'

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
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.description)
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
