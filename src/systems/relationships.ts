import {
  RELATIONSHIP_DIMENSIONS,
  type RelationshipDimension,
  type RelationshipState,
} from '../types/content.ts'
import type { WorldState } from './world-state.ts'

const EMPTY_RELATIONSHIP: RelationshipState = {
  trust: 0,
  affection: 0,
  conflict: 0,
}

function isRelationshipState(value: unknown): value is RelationshipState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  const relationship = value as Record<string, unknown>
  return RELATIONSHIP_DIMENSIONS.every(
    (dimension) =>
      typeof relationship[dimension] === 'number' &&
      Number.isSafeInteger(relationship[dimension]) &&
      relationship[dimension] >= 0,
  )
}

export function isRelationshipDimension(
  value: unknown,
): value is RelationshipDimension {
  return RELATIONSHIP_DIMENSIONS.some((dimension) => dimension === value)
}

export function getRelationshipState(
  state: WorldState,
  npcId: string,
): RelationshipState {
  if (!npcId.trim()) throw new Error('Relationship NPC id must not be empty')
  const relationship = state.relationships[npcId]
  if (relationship === undefined) return { ...EMPTY_RELATIONSHIP }
  if (!isRelationshipState(relationship)) {
    throw new Error(`Invalid relationship state for ${npcId}`)
  }
  return { ...relationship }
}

export function changeRelationship(
  state: WorldState,
  npcId: string,
  change: number,
  dimension: RelationshipDimension = 'trust',
): WorldState {
  if (!npcId.trim()) throw new Error('Relationship NPC id must not be empty')
  if (!isRelationshipDimension(dimension)) {
    throw new Error(`Invalid relationship dimension: ${dimension}`)
  }
  if (!Number.isSafeInteger(change)) {
    throw new Error('Relationship change must be a safe integer')
  }

  const current = getRelationshipState(state, npcId)
  const nextValue = Math.max(0, current[dimension] + change)
  if (!Number.isSafeInteger(nextValue)) {
    throw new Error(
      `Relationship value exceeds the safe integer range: ${npcId}`,
    )
  }

  return {
    ...state,
    relationships: {
      ...state.relationships,
      [npcId]: {
        ...current,
        [dimension]: nextValue,
      },
    },
  }
}
