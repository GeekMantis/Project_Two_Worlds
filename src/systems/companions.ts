import companionContent from '../data/companions.json'
import { loadJsonContent } from './content-loader.ts'
import type { WorldState } from './world-state.ts'

export interface CompanionDefinition {
  id: string
  name: string
  archetype: string
  history: string
  faction: string
  needFlag: string
  minimumTrust: number
  initial: CompanionValues
  traitRules: {
    id: string
    options: { id: string; belief: string; supportLoyaltyBonus: number }[]
  }[]
}

interface CompanionValues {
  loyalty: number
  trust: number
  safety: number
  ambition: number
}

export interface CompanionState extends CompanionValues {
  traits: Record<string, string>
  status: 'available' | 'party' | 'left'
  safetyFailures: number
  recoveryReady: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0
const isScore = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value >= 0 &&
  value <= 100
const scoreKeys = ['loyalty', 'trust', 'safety', 'ambition'] as const
const isValues = (value: unknown): value is CompanionValues =>
  isRecord(value) && scoreKeys.every((key) => isScore(value[key]))

export function isCompanionContent(
  value: unknown,
): value is CompanionDefinition[] {
  if (!Array.isArray(value) || value.length === 0) return false
  const ids = new Set<string>()
  return value.every((entry) => {
    if (
      !isRecord(entry) ||
      !isText(entry.id) ||
      ids.has(entry.id) ||
      !isText(entry.name) ||
      !isText(entry.archetype) ||
      !isText(entry.history) ||
      !isText(entry.faction) ||
      !isText(entry.needFlag) ||
      !isScore(entry.minimumTrust) ||
      !isValues(entry.initial) ||
      !Array.isArray(entry.traitRules) ||
      entry.traitRules.length === 0
    )
      return false
    ids.add(entry.id)
    const rules = new Set<string>()
    return entry.traitRules.every((rule: unknown) => {
      if (
        !isRecord(rule) ||
        !isText(rule.id) ||
        rules.has(rule.id) ||
        !Array.isArray(rule.options) ||
        rule.options.length < 2
      )
        return false
      rules.add(rule.id)
      const options = new Set<string>()
      return rule.options.every((option: unknown) => {
        if (
          !isRecord(option) ||
          !isText(option.id) ||
          options.has(option.id) ||
          !isText(option.belief) ||
          !isScore(option.supportLoyaltyBonus)
        )
          return false
        options.add(option.id)
        return true
      })
    })
  })
}

export function isCompanionStates(
  value: unknown,
): value is Record<string, CompanionState> {
  return (
    isRecord(value) &&
    Object.entries(value).every(
      ([id, companion]) =>
        isText(id) &&
        isValues(companion) &&
        isRecord(companion) &&
        isRecord(companion.traits) &&
        Object.entries(companion.traits).every(
          ([rule, trait]) => isText(rule) && isText(trait),
        ) &&
        (companion.status === 'available' ||
          companion.status === 'party' ||
          companion.status === 'left') &&
        typeof companion.safetyFailures === 'number' &&
        Number.isSafeInteger(companion.safetyFailures) &&
        companion.safetyFailures >= 0 &&
        typeof companion.recoveryReady === 'boolean',
    )
  )
}

export function getCompanionDefinitions(): CompanionDefinition[] {
  if (!isCompanionContent(companionContent))
    throw new Error('Invalid companion content')
  return companionContent
}

export function loadCompanions(
  url = new URL('../data/companions.json', import.meta.url).href,
): Promise<CompanionDefinition[]> {
  return loadJsonContent(url, isCompanionContent)
}

export function initializeCompanions(
  state: WorldState,
  definitions: CompanionDefinition[],
  random: () => number = Math.random,
): WorldState {
  if (!isCompanionContent(definitions))
    throw new Error('Invalid companion content')
  const companions = { ...state.companions }
  for (const definition of definitions) {
    if (companions[definition.id]) continue
    const traits: Record<string, string> = {}
    for (const rule of definition.traitRules) {
      const roll = random()
      if (!Number.isFinite(roll) || roll < 0 || roll >= 1)
        throw new Error('Invalid companion random roll')
      traits[rule.id] = rule.options[Math.floor(roll * rule.options.length)]!.id
    }
    companions[definition.id] = {
      ...definition.initial,
      traits,
      status: 'available',
      safetyFailures: 0,
      recoveryReady: false,
    }
  }
  return { ...state, companions }
}

function getCompanion(
  state: WorldState,
  definition: CompanionDefinition,
): CompanionState {
  const companion = state.companions[definition.id]
  if (!companion) throw new Error(`Unknown companion: ${definition.id}`)
  return companion
}

export function joinCompanion(
  state: WorldState,
  definition: CompanionDefinition,
): WorldState {
  const companion = getCompanion(state, definition)
  if (
    companion.status === 'party' ||
    !state.flags[definition.needFlag] ||
    companion.trust < definition.minimumTrust ||
    (companion.status === 'left' && !companion.recoveryReady)
  ) {
    throw new Error('Companion cannot join')
  }
  return {
    ...state,
    companions: {
      ...state.companions,
      [definition.id]: {
        ...companion,
        status: 'party',
        safetyFailures: 0,
        recoveryReady: false,
      },
    },
  }
}

export function reactCompanion(
  state: WorldState,
  definition: CompanionDefinition,
  event: 'support' | 'broken-promise' | 'safety-failure' | 'make-amends',
): WorldState {
  const companion = getCompanion(state, definition)
  if (
    (event === 'make-amends' && companion.status !== 'left') ||
    (event !== 'make-amends' && companion.status !== 'party')
  ) {
    throw new Error('Companion reaction is unavailable')
  }
  const clamp = (value: number): number => Math.max(0, Math.min(100, value))
  const bonus = definition.traitRules.reduce((sum, rule) => {
    const option = rule.options.find(
      (entry) => entry.id === companion.traits[rule.id],
    )
    if (!option) throw new Error('Invalid saved companion trait')
    return sum + option.supportLoyaltyBonus
  }, 0)
  const next = { ...companion }
  if (event === 'support') {
    next.loyalty = clamp(next.loyalty + 5 + bonus)
    next.trust = clamp(next.trust + 5)
  } else if (event === 'broken-promise') {
    next.loyalty = clamp(next.loyalty - 20)
    next.trust = clamp(next.trust - 20)
    next.status = 'left'
  } else if (event === 'safety-failure') {
    next.safety = clamp(next.safety - 20)
    next.loyalty = clamp(next.loyalty - 10)
    next.safetyFailures++
    if (next.safetyFailures >= 2) next.status = 'left'
  } else {
    next.trust = clamp(next.trust + 20)
    next.loyalty = clamp(next.loyalty + 20)
    next.safety = clamp(next.safety + 20)
    next.recoveryReady = true
  }
  if (next.status === 'party' && (next.loyalty < 10 || next.trust < 10))
    next.status = 'left'
  return {
    ...state,
    companions: { ...state.companions, [definition.id]: next },
  }
}
