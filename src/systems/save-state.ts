import type {
  EconomyLedgerEntry,
  EconomyState,
  RelationshipState,
  WorkShiftResponse,
  WorkShiftResponseValue,
} from '../types/content.ts'
import { RELATIONSHIP_DIMENSIONS } from '../types/content.ts'
import { isCompanionStates } from './companions.ts'
import { isCrossWorldPuzzleStates } from './cross-world-puzzles.ts'
import { isEquipmentInventory } from './equipment.ts'
import {
  createDefaultPersonalityState,
  isPersonalityState,
  isPersonalityTrait,
  type PersonalityState,
} from './personality.ts'
import type { WorldState } from './world-state.ts'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const SAVE_KEY = 'project-two-worlds-save'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isInventory(value: unknown): value is Record<string, number> {
  return (
    isRecord(value) &&
    Object.entries(value).every(
      ([itemId, quantity]) =>
        isNonEmptyString(itemId) &&
        typeof quantity === 'number' &&
        Number.isSafeInteger(quantity) &&
        quantity >= 0,
    )
  )
}

function isShopStock(
  value: unknown,
): value is Record<string, Record<string, number>> {
  return (
    isRecord(value) &&
    Object.entries(value).every(
      ([shopId, stock]) =>
        isNonEmptyString(shopId) &&
        isRecord(stock) &&
        Object.entries(stock).every(
          ([itemId, quantity]) =>
            isNonEmptyString(itemId) &&
            typeof quantity === 'number' &&
            Number.isSafeInteger(quantity) &&
            quantity >= 0,
        ),
    )
  )
}

function isRelationshipState(value: unknown): value is RelationshipState {
  if (!isRecord(value)) return false
  return RELATIONSHIP_DIMENSIONS.every(
    (dimension) =>
      typeof value[dimension] === 'number' &&
      Number.isSafeInteger(value[dimension]) &&
      value[dimension] >= 0,
  )
}

function isRelationships(
  value: unknown,
): value is Record<string, RelationshipState | number> {
  return (
    isRecord(value) &&
    Object.entries(value).every(
      ([npcId, relationship]) =>
        isNonEmptyString(npcId) &&
        ((typeof relationship === 'number' &&
          Number.isSafeInteger(relationship) &&
          relationship >= 0) ||
          isRelationshipState(relationship)),
    )
  )
}

function normalizeRelationships(
  relationships: Record<string, RelationshipState | number>,
): Record<string, RelationshipState> {
  return Object.fromEntries(
    Object.entries(relationships).map(([npcId, relationship]) => [
      npcId,
      typeof relationship === 'number'
        ? { trust: relationship, affection: 0, conflict: 0 }
        : relationship,
    ]),
  )
}

function isWorkShiftResponseValue(
  value: unknown,
): value is WorkShiftResponseValue {
  return value === 'accepted' || value === 'declined'
}

function isWorkShiftResponse(value: unknown): value is WorkShiftResponse {
  return (
    isRecord(value) &&
    typeof value.week === 'number' &&
    Number.isSafeInteger(value.week) &&
    value.week > 0 &&
    isNonEmptyString(value.jobId) &&
    isNonEmptyString(value.shiftId) &&
    isWorkShiftResponseValue(value.response)
  )
}

function isEconomyLedgerEntry(value: unknown): value is EconomyLedgerEntry {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    typeof value.day !== 'number' ||
    !Number.isSafeInteger(value.day) ||
    value.day < 1 ||
    typeof value.amount !== 'number' ||
    !Number.isSafeInteger(value.amount)
  ) {
    return false
  }

  if (value.type === 'wages') {
    return (
      isNonEmptyString(value.jobId) &&
      typeof value.week === 'number' &&
      Number.isSafeInteger(value.week) &&
      value.week > 0 &&
      value.amount >= 0
    )
  }
  if (value.type === 'purchase' || value.type === 'sale') {
    return (
      isNonEmptyString(value.shopId) &&
      isNonEmptyString(value.itemId) &&
      typeof value.quantity === 'number' &&
      Number.isSafeInteger(value.quantity) &&
      value.quantity > 0 &&
      (value.type === 'purchase' ? value.amount < 0 : value.amount > 0)
    )
  }
  return (
    value.type === 'rent' &&
    typeof value.dueDay === 'number' &&
    Number.isSafeInteger(value.dueDay) &&
    value.dueDay > 0 &&
    value.amount < 0
  )
}

function isEconomyState(value: unknown): value is EconomyState {
  return (
    isRecord(value) &&
    typeof value.balance === 'number' &&
    Number.isSafeInteger(value.balance) &&
    value.balance >= 0 &&
    Array.isArray(value.ledger) &&
    value.ledger.every(isEconomyLedgerEntry)
  )
}

export function serializeWorldState(state: WorldState): string {
  return JSON.stringify(state)
}

export function deserializeWorldState(serialized: string): WorldState {
  const value: unknown = JSON.parse(serialized)

  if (
    !isRecord(value) ||
    !('currentWorld' in value) ||
    (value.currentWorld !== 'real-world' && value.currentWorld !== 'asterra') ||
    !('realWorldTime' in value) ||
    !isRecord(value.realWorldTime) ||
    !('character' in value) ||
    (value.character !== null &&
      (!isRecord(value.character) ||
        !isPersonalityTrait(value.character.startingTrait))) ||
    !('player' in value) ||
    !isRecord(value.player) ||
    !('skills' in value.player) ||
    !isRecord(value.player.skills) ||
    !isInventory(value.inventory) ||
    ('equipment' in value && !isEquipmentInventory(value.equipment)) ||
    ('shopStock' in value && !isShopStock(value.shopStock)) ||
    !isRelationships(value.relationships) ||
    !('clues' in value) ||
    !('flags' in value)
  ) {
    throw new Error('Invalid saved WorldState')
  }

  const workShiftResponses =
    'workShiftResponses' in value ? value.workShiftResponses : []
  if (
    !Array.isArray(workShiftResponses) ||
    !workShiftResponses.every(isWorkShiftResponse)
  ) {
    throw new Error('Invalid saved WorldState')
  }

  const economy =
    'economy' in value ? value.economy : { balance: 0, ledger: [] }
  if (!isEconomyState(economy)) {
    throw new Error('Invalid saved WorldState')
  }

  const shopStock = 'shopStock' in value ? value.shopStock : {}
  if (!isShopStock(shopStock)) {
    throw new Error('Invalid saved WorldState')
  }

  const relationships = normalizeRelationships(value.relationships)

  const companions = 'companions' in value ? value.companions : {}
  const puzzles = 'puzzles' in value ? value.puzzles : {}
  const worldEvents =
    'worldEvents' in value
      ? value.worldEvents
      : { 'real-world': {}, asterra: {} }
  if (
    !isCompanionStates(companions) ||
    !isCrossWorldPuzzleStates(puzzles) ||
    !isRecord(worldEvents) ||
    !['real-world', 'asterra'].every(
      (world) =>
        isRecord(worldEvents[world]) &&
        Object.entries(worldEvents[world]).every(
          ([id, priority]) =>
            isNonEmptyString(id) &&
            typeof priority === 'number' &&
            Number.isSafeInteger(priority) &&
            priority > 0,
        ),
    )
  ) {
    throw new Error('Invalid saved WorldState')
  }

  const skillExperience =
    'skillExperience' in value.player ? value.player.skillExperience : {}

  if (!isRecord(skillExperience)) {
    throw new Error('Invalid saved WorldState')
  }

  let personality: PersonalityState
  if ('personality' in value.player) {
    if (!isPersonalityState(value.player.personality)) {
      throw new Error('Invalid saved WorldState')
    }
    personality = value.player.personality
  } else {
    personality = createDefaultPersonalityState()
    if (
      isRecord(value.character) &&
      isPersonalityTrait(value.character.startingTrait)
    ) {
      personality[value.character.startingTrait] = 1
    }
  }

  const savedStartingTrait = isRecord(value.character)
    ? value.character.startingTrait
    : null
  const personalityFocus =
    'personalityFocus' in value.player
      ? value.player.personalityFocus
      : isPersonalityTrait(savedStartingTrait)
        ? savedStartingTrait
        : null
  const recentPersonalityDecision =
    'recentPersonalityDecision' in value.player
      ? value.player.recentPersonalityDecision
      : null

  if (
    (personalityFocus !== null && !isPersonalityTrait(personalityFocus)) ||
    (recentPersonalityDecision !== null &&
      !isPersonalityTrait(recentPersonalityDecision))
  ) {
    throw new Error('Invalid saved WorldState')
  }

  const crossWorldTravel =
    'crossWorldTravel' in value && isRecord(value.crossWorldTravel)
      ? value.crossWorldTravel
      : null
  const portalCharges =
    crossWorldTravel !== null && isRecord(crossWorldTravel.portalCharges)
      ? crossWorldTravel.portalCharges
      : {}
  if (
    !Object.entries(portalCharges).every(
      ([portalId, charge]) =>
        isNonEmptyString(portalId) &&
        typeof charge === 'number' &&
        Number.isSafeInteger(charge) &&
        charge >= 0,
    )
  ) {
    throw new Error('Invalid saved WorldState')
  }

  const lastDestination =
    crossWorldTravel?.lastDestination === 'real-world' ||
    crossWorldTravel?.lastDestination === 'asterra'
      ? crossWorldTravel.lastDestination
      : null
  const travelCount =
    crossWorldTravel &&
    typeof crossWorldTravel.travelCount === 'number' &&
    Number.isSafeInteger(crossWorldTravel.travelCount) &&
    crossWorldTravel.travelCount >= 0
      ? crossWorldTravel.travelCount
      : 0
  const lastTravelDay =
    crossWorldTravel &&
    typeof crossWorldTravel.lastTravelDay === 'number' &&
    Number.isSafeInteger(crossWorldTravel.lastTravelDay) &&
    crossWorldTravel.lastTravelDay >= 1
      ? crossWorldTravel.lastTravelDay
      : null

  return {
    ...value,
    companions,
    puzzles,
    worldEvents,
    economy,
    shopStock,
    relationships,
    workShiftResponses,
    crossWorldTravel: {
      lastDestination,
      travelCount,
      lastTravelDay,
      portalCharges,
    },
    player: {
      ...value.player,
      skillExperience,
      personality,
      personalityFocus,
      recentPersonalityDecision,
    },
  } as WorldState
}

export function saveWorldState(
  storage: StorageLike,
  state: WorldState,
  key = SAVE_KEY,
): void {
  storage.setItem(key, serializeWorldState(state))
}

export function loadWorldState(
  storage: StorageLike,
  key = SAVE_KEY,
): WorldState | null {
  const serialized = storage.getItem(key)
  return serialized ? deserializeWorldState(serialized) : null
}
