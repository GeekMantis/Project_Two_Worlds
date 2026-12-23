import type { ButterflyPortalDefinition } from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import {
  setWorldStateFlag,
  travelToWorld,
  type WorldState,
} from './world-state.ts'

const DEFAULT_PORTALS_URL = new URL('../data/portals.json', import.meta.url)
  .href
const WORLDS = ['real-world', 'asterra'] as const
const PERIODS = ['morning', 'afternoon', 'evening', 'night'] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isPortal(value: unknown): value is ButterflyPortalDefinition {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    WORLDS.some((world) => world === value.sourceWorld) &&
    WORLDS.some((world) => world === value.destinationWorld) &&
    value.sourceWorld !== value.destinationWorld &&
    isPositiveSafeInteger(value.minimumDay) &&
    isRecord(value.requiredFlags) &&
    Object.entries(value.requiredFlags).every(
      ([flagId, enabled]) =>
        isNonEmptyString(flagId) && typeof enabled === 'boolean',
    ) &&
    isPositiveSafeInteger(value.realWorldTimeCost) &&
    isPositiveSafeInteger(value.chargeCost) &&
    (value.consequence === undefined ||
      (isRecord(value.consequence) &&
        isNonEmptyString(value.consequence.id) &&
        isRecord(value.consequence.worlds) &&
        WORLDS.every((world) => {
          const effect = (
            value.consequence as { worlds: Record<string, unknown> }
          ).worlds[world]
          return (
            isRecord(effect) &&
            isNonEmptyString(effect.flag) &&
            isPositiveSafeInteger(effect.eventPriority)
          )
        })))
  )
}

export function isPortalContent(
  value: unknown,
): value is ButterflyPortalDefinition[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isPortal)) {
    return false
  }
  const ids = value.map((portal) => portal.id)
  return new Set(ids).size === ids.length
}

export function loadPortals(
  url = DEFAULT_PORTALS_URL,
): Promise<ButterflyPortalDefinition[]> {
  return loadJsonContent(url, isPortalContent)
}

function advanceRealWorldTime(state: WorldState, periods: number): WorldState {
  let day = state.realWorldTime.day
  let periodIndex = PERIODS.indexOf(state.realWorldTime.period)
  for (let index = 0; index < periods; index++) {
    periodIndex++
    if (periodIndex === PERIODS.length) {
      periodIndex = 0
      day++
    }
  }
  if (!Number.isSafeInteger(day) || day < 1) {
    throw new Error('Portal travel exceeded the Real-World day limit')
  }
  return {
    ...state,
    realWorldTime: { day, period: PERIODS[periodIndex]! },
  }
}

export function returnThroughStablePortal(state: WorldState): WorldState {
  if (state.currentWorld !== 'asterra') {
    throw new Error('Stable return requires Asterra')
  }
  return advanceRealWorldTime(travelToWorld(state, 'real-world'), 1)
}

export function useButterflyPortal(
  state: WorldState,
  portal: ButterflyPortalDefinition,
): WorldState {
  if (!isPortal(portal)) throw new Error('Invalid Butterfly Portal')
  if (state.currentWorld !== portal.sourceWorld) {
    throw new Error(`Butterfly Portal is unavailable in ${state.currentWorld}`)
  }
  if (state.realWorldTime.day < portal.minimumDay) {
    throw new Error(`Butterfly Portal requires day ${portal.minimumDay}`)
  }
  for (const [flagId, enabled] of Object.entries(portal.requiredFlags)) {
    if ((state.flags[flagId] ?? false) !== enabled) {
      throw new Error(`Butterfly Portal requires flag ${flagId}=${enabled}`)
    }
  }

  const charge = state.crossWorldTravel.portalCharges[portal.id] ?? 1
  if (!Number.isSafeInteger(charge) || charge < 0) {
    throw new Error(`Invalid portal charge for ${portal.id}`)
  }
  if (charge < portal.chargeCost) {
    throw new Error(`Butterfly Portal ${portal.id} has no charge`)
  }

  let nextState = travelToWorld(state, portal.destinationWorld)
  nextState = advanceRealWorldTime(nextState, portal.realWorldTimeCost)
  nextState = {
    ...nextState,
    crossWorldTravel: {
      ...nextState.crossWorldTravel,
      portalCharges: {
        ...nextState.crossWorldTravel.portalCharges,
        [portal.id]: charge - portal.chargeCost,
      },
    },
  }
  nextState = setWorldStateFlag(nextState, 'butterfly_portal_used', true)
  if (portal.consequence) {
    const consequence = portal.consequence
    for (const world of WORLDS) {
      const effect = consequence.worlds[world]
      nextState = setWorldStateFlag(nextState, effect.flag, true)
      nextState = {
        ...nextState,
        worldEvents: {
          ...nextState.worldEvents,
          [world]: {
            ...nextState.worldEvents[world],
            [consequence.id]: effect.eventPriority,
          },
        },
      }
    }
  }
  return nextState
}
