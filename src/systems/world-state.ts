import type {
  EconomyState,
  RealWorldSkill,
  RelationshipDimension,
  RelationshipState,
  WorkShiftResponse,
} from '../types/content.ts'
import type { CompanionState } from './companions.ts'
import type { CrossWorldPuzzleState } from './cross-world-puzzles.ts'
import type { EquipmentInventory } from './equipment.ts'
import {
  createDefaultPersonalityState,
  type PersonalityState,
  type PersonalityTrait,
} from './personality.ts'
import { changeRelationship } from './relationships.ts'

export type WorldId = 'real-world' | 'asterra'

export interface WorldState {
  currentWorld: WorldId
  companions: Record<string, CompanionState>
  puzzles: Record<string, CrossWorldPuzzleState>
  worldEvents: Record<WorldId, Record<string, number>>
  crossWorldTravel: {
    lastDestination: WorldId | null
    travelCount: number
    lastTravelDay: number | null
    portalCharges: Record<string, number>
  }
  character: {
    backgroundId: string
    startingTrait: PersonalityTrait
  } | null
  realWorldTime: {
    day: number
    period: 'morning' | 'afternoon' | 'evening' | 'night'
  }
  player: {
    skills: Record<string, number>
    skillExperience: Record<string, number>
    personality: PersonalityState
    personalityFocus: PersonalityTrait | null
    recentPersonalityDecision: PersonalityTrait | null
  }
  inventory: Record<string, number>
  equipment?: EquipmentInventory
  relationships: Record<string, RelationshipState>
  shopStock: Record<string, Record<string, number>>
  economy: EconomyState
  workShiftResponses: WorkShiftResponse[]
  clues: string[]
  flags: Record<string, boolean>
}

export interface CrossWorldEffect {
  targetWorld: WorldId
  flag?: {
    id: string
    value: boolean
  }
  inventory?: {
    itemId: string
    change: number
  }
  relationship?: {
    npcId: string
    change: number
    dimension?: RelationshipDimension
  }
}

export function createDefaultWorldState(): WorldState {
  return {
    currentWorld: 'real-world',
    companions: {},
    puzzles: {},
    worldEvents: { 'real-world': {}, asterra: {} },
    crossWorldTravel: {
      lastDestination: null,
      travelCount: 0,
      lastTravelDay: null,
      portalCharges: {},
    },
    character: null,
    realWorldTime: {
      day: 1,
      period: 'morning',
    },
    player: {
      skills: {},
      skillExperience: {},
      personality: createDefaultPersonalityState(),
      personalityFocus: null,
      recentPersonalityDecision: null,
    },
    inventory: {},
    relationships: {},
    shopStock: {},
    economy: { balance: 0, ledger: [] },
    workShiftResponses: [],
    clues: [],
    flags: {},
  }
}

export function setWorldStateFlag(
  state: WorldState,
  flag: string,
  value: boolean,
): WorldState {
  return {
    ...state,
    flags: {
      ...state.flags,
      [flag]: value,
    },
  }
}

export function changeWorldStateInventory(
  state: WorldState,
  itemId: string,
  change: number,
): WorldState {
  if (!itemId.trim()) throw new Error('Inventory item id must not be empty')
  if (!Number.isSafeInteger(change)) {
    throw new Error('Inventory change must be a safe integer')
  }

  const currentQuantity = state.inventory[itemId] ?? 0
  if (!Number.isSafeInteger(currentQuantity) || currentQuantity < 0) {
    throw new Error(`Invalid inventory quantity for ${itemId}`)
  }
  const quantity = Math.max(0, currentQuantity + change)
  if (!Number.isSafeInteger(quantity)) {
    throw new Error(
      `Inventory quantity exceeds the safe integer range for ${itemId}`,
    )
  }

  return {
    ...state,
    inventory: {
      ...state.inventory,
      [itemId]: quantity,
    },
  }
}

export function travelToWorld(
  state: WorldState,
  destination: WorldId,
): WorldState {
  return {
    ...state,
    currentWorld: destination,
    crossWorldTravel: {
      ...state.crossWorldTravel,
      lastDestination: destination,
      travelCount: state.crossWorldTravel.travelCount + 1,
      lastTravelDay: state.realWorldTime.day,
    },
  }
}

export function applyCharacterCreation(
  state: WorldState,
  backgroundId: string,
  startingTrait: PersonalityTrait,
  startingSkills: Partial<Record<RealWorldSkill, number>> = {},
): WorldState {
  return {
    ...state,
    character: {
      backgroundId,
      startingTrait,
    },
    player: {
      ...state.player,
      skills: {
        ...state.player.skills,
        ...startingSkills,
      },
      skillExperience: {
        ...state.player.skillExperience,
        ...Object.fromEntries(
          Object.keys(startingSkills).map((skillId) => [skillId, 0]),
        ),
      },
      personality: {
        ...state.player.personality,
        [startingTrait]: Math.max(state.player.personality[startingTrait], 1),
      },
      personalityFocus: startingTrait,
      recentPersonalityDecision: null,
    },
  }
}

export function applyCrossWorldEffect(
  state: WorldState,
  effect: CrossWorldEffect,
): WorldState {
  let changed = travelToWorld(state, effect.targetWorld)

  if (effect.flag) {
    changed = setWorldStateFlag(changed, effect.flag.id, effect.flag.value)
  }

  if (effect.inventory) {
    changed = changeWorldStateInventory(
      changed,
      effect.inventory.itemId,
      effect.inventory.change,
    )
  }

  if (effect.relationship) {
    changed = changeRelationship(
      changed,
      effect.relationship.npcId,
      effect.relationship.change,
      effect.relationship.dimension,
    )
  }

  return changed
}
