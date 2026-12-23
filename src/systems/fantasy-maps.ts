import mapContent from '../data/fantasy-maps.json'
import { loadJsonContent } from './content-loader.ts'

const DEFAULT_MAPS_URL = new URL('../data/fantasy-maps.json', import.meta.url)
  .href
const TERRAIN_TILES = new Set(['#', '.', 'H', 'S', 'V', 'W', 'E', 'B'])
const LOCATION_TYPES = [
  'safe-hub',
  'interactable',
  'exit',
  'treasure',
  'entrance',
  'puzzle',
  'boss-arena',
] as const

export interface FantasyMapLocation {
  id: string
  name: string
  type: (typeof LOCATION_TYPES)[number]
  x: number
  y: number
}

export interface FantasyEncounter {
  id: string
  name: string
  enemies: { enemyId: string; count: number }[]
}

export interface FantasyMapDefinition {
  id: string
  name: string
  region: string
  tileSize: number
  width: number
  height: number
  terrain: string[]
  playerStart: { x: number; y: number }
  locations: FantasyMapLocation[]
  encounters: FantasyEncounter[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isCoordinate(value: unknown, limit: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value < limit
  )
}

function isLocation(value: unknown, width: number, height: number): boolean {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    LOCATION_TYPES.some((type) => type === value.type) &&
    isCoordinate(value.x, width) &&
    isCoordinate(value.y, height)
  )
}

function isEncounter(value: unknown): value is FantasyEncounter {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    Array.isArray(value.enemies) &&
    value.enemies.length > 0 &&
    value.enemies.every(
      (enemy) =>
        isRecord(enemy) &&
        isNonEmptyString(enemy.enemyId) &&
        isPositiveInteger(enemy.count),
    )
  )
}

function isFantasyMap(value: unknown): value is FantasyMapDefinition {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !isNonEmptyString(value.region) ||
    !isPositiveInteger(value.tileSize) ||
    !isPositiveInteger(value.width) ||
    !isPositiveInteger(value.height) ||
    !Array.isArray(value.terrain) ||
    value.terrain.length !== value.height ||
    !value.terrain.every(
      (row) =>
        typeof row === 'string' &&
        row.length === value.width &&
        [...row].every((tile) => TERRAIN_TILES.has(tile)),
    ) ||
    !isRecord(value.playerStart) ||
    !isCoordinate(value.playerStart.x, value.width) ||
    !isCoordinate(value.playerStart.y, value.height) ||
    value.terrain[value.playerStart.y][value.playerStart.x] === '#' ||
    !Array.isArray(value.locations) ||
    !value.locations.every((location) =>
      isLocation(location, value.width as number, value.height as number),
    ) ||
    !Array.isArray(value.encounters) ||
    !value.encounters.every(isEncounter)
  ) {
    return false
  }

  const ids = new Set<string>()
  return (
    [...value.locations, ...value.encounters].every((entry) => {
      if (!isRecord(entry) || ids.has(entry.id as string)) return false
      ids.add(entry.id as string)
      return true
    }) &&
    value.locations.every(
      (location) =>
        value.terrain[location.y as number][location.x as number] !== '#',
    )
  )
}

export function isFantasyMapContent(
  value: unknown,
): value is FantasyMapDefinition[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isFantasyMap)
  ) {
    return false
  }

  const mapIds = new Set<string>()
  return value.every((map) => {
    if (mapIds.has(map.id)) return false
    mapIds.add(map.id)
    return true
  })
}

export function loadFantasyMaps(
  url = DEFAULT_MAPS_URL,
): Promise<FantasyMapDefinition[]> {
  return loadJsonContent(url, isFantasyMapContent)
}

export function getFantasyMap(mapId: string): FantasyMapDefinition | undefined {
  if (!isFantasyMapContent(mapContent)) {
    throw new Error('Invalid fantasy map content')
  }
  return mapContent.find((map) => map.id === mapId)
}
