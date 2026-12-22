import type { GlitchDefinition } from '../types/content.ts'
import { ECHO_PHASES } from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import { setWorldStateFlag, type WorldState } from './world-state.ts'

const DEFAULT_GLITCHES_URL = new URL('../data/glitches.json', import.meta.url)
  .href
const WORLDS = ['real-world', 'asterra'] as const
const WORK_PERIODS = ['morning', 'afternoon', 'evening', 'night'] as const
const TRIGGERED_FLAG_PREFIX = 'echo_glitch_triggered_'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isStringList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(isNonEmptyString) &&
    new Set(value).size === value.length
  )
}

function isGlitchDefinition(value: unknown): value is GlitchDefinition {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !ECHO_PHASES.some((phase) => phase === value.phase) ||
    !WORLDS.some((world) => world === value.world) ||
    !isRecord(value.trigger) ||
    !isPositiveSafeInteger(value.trigger.minimumDay) ||
    !isRecord(value.trigger.requiredFlags) ||
    !isStringList(value.trigger.requiredClues)
  ) {
    return false
  }

  return Object.entries(value.trigger.requiredFlags).every(
    ([flagId, enabled]) =>
      isNonEmptyString(flagId) && typeof enabled === 'boolean',
  )
}

export function isGlitchContent(value: unknown): value is GlitchDefinition[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isGlitchDefinition)
  ) {
    return false
  }

  const ids = new Set<string>()
  return value.every((glitch: GlitchDefinition) => {
    if (ids.has(glitch.id)) return false
    ids.add(glitch.id)
    return true
  })
}

export function loadGlitches(
  url = DEFAULT_GLITCHES_URL,
): Promise<GlitchDefinition[]> {
  return loadJsonContent(url, isGlitchContent)
}

export interface GlitchEvent {
  id: string
  phase: GlitchDefinition['phase']
  world: GlitchDefinition['world']
}

export interface GlitchTriggerEvaluation {
  state: WorldState
  triggered: GlitchEvent[]
}

function isValidWorldState(state: WorldState): boolean {
  if (
    !isRecord(state) ||
    !WORLDS.some((world) => world === state.currentWorld) ||
    !isRecord(state.realWorldTime) ||
    !isPositiveSafeInteger(state.realWorldTime.day) ||
    !WORK_PERIODS.some((period) => period === state.realWorldTime.period) ||
    !isStringList(state.clues) ||
    !isRecord(state.flags)
  ) {
    return false
  }

  return Object.entries(state.flags).every(
    ([flagId, value]) => isNonEmptyString(flagId) && typeof value === 'boolean',
  )
}

function hasMetTrigger(state: WorldState, glitch: GlitchDefinition): boolean {
  return (
    state.currentWorld === glitch.world &&
    state.realWorldTime.day >= glitch.trigger.minimumDay &&
    Object.entries(glitch.trigger.requiredFlags).every(
      ([flagId, expected]) => (state.flags[flagId] ?? false) === expected,
    ) &&
    glitch.trigger.requiredClues.every((clue) => state.clues.includes(clue))
  )
}

export function evaluateGlitchTriggers(
  state: WorldState,
  definitions: GlitchDefinition[],
): GlitchTriggerEvaluation {
  if (!isValidWorldState(state)) {
    throw new Error('Invalid WorldState for glitch trigger evaluation')
  }
  if (!isGlitchContent(definitions)) {
    throw new Error('Invalid glitch definitions')
  }

  const triggered = definitions.filter(
    (glitch) =>
      state.flags[`${TRIGGERED_FLAG_PREFIX}${glitch.id}`] !== true &&
      hasMetTrigger(state, glitch),
  )

  let nextState = state
  for (const glitch of triggered) {
    nextState = setWorldStateFlag(
      nextState,
      `${TRIGGERED_FLAG_PREFIX}${glitch.id}`,
      true,
    )
  }

  return {
    state: nextState,
    triggered: triggered.map(({ id, phase, world }) => ({ id, phase, world })),
  }
}
