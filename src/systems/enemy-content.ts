import enemyContent from '../data/enemies.json'
import type { CombatAbility, CombatStats } from './combat.ts'
import { loadJsonContent } from './content-loader.ts'

const DEFAULT_ENEMIES_URL = new URL('../data/enemies.json', import.meta.url)
  .href

export interface EnemyDefinition {
  id: string
  name: string
  description: string
  ai: 'aggressive' | 'boss'
  stats: CombatStats
  abilities: CombatAbility[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isNonnegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isCombatStats(value: unknown): value is CombatStats {
  return (
    isRecord(value) &&
    Number.isSafeInteger(value.maxHp) &&
    (value.maxHp as number) > 0 &&
    isNonnegativeInteger(value.maxMp) &&
    isNonnegativeInteger(value.attack) &&
    isNonnegativeInteger(value.defense) &&
    isNonnegativeInteger(value.speed)
  )
}

function isCombatAbility(value: unknown): value is CombatAbility {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    (value.kind === 'damage' || value.kind === 'heal') &&
    (value.target === 'enemy' ||
      value.target === 'ally' ||
      value.target === 'self') &&
    Number.isSafeInteger(value.power) &&
    (value.power as number) > 0 &&
    isNonnegativeInteger(value.manaCost)
  )
}

function isEnemyDefinition(value: unknown): value is EnemyDefinition {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isNonEmptyString(value.description) &&
    (value.ai === 'aggressive' || value.ai === 'boss') &&
    isCombatStats(value.stats) &&
    Array.isArray(value.abilities) &&
    value.abilities.every(isCombatAbility)
  )
}

export function isEnemyContent(value: unknown): value is EnemyDefinition[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isEnemyDefinition)
  ) {
    return false
  }

  const ids = new Set<string>()
  return value.every((enemy) => {
    if (ids.has(enemy.id)) return false
    ids.add(enemy.id)
    return true
  })
}

export function loadEnemies(
  url = DEFAULT_ENEMIES_URL,
): Promise<EnemyDefinition[]> {
  return loadJsonContent(url, isEnemyContent)
}

export function getEnemyDefinitions(): EnemyDefinition[] {
  if (!isEnemyContent(enemyContent)) {
    throw new Error('Invalid enemy content')
  }
  return enemyContent
}
