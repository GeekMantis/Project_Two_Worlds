import equipmentContent from '../data/equipment.json'
import {
  createCombatant,
  type CombatAbility,
  type Combatant,
  type CombatStats,
} from './combat.ts'
import { loadJsonContent } from './content-loader.ts'
import type { WorldState } from './world-state.ts'

const DEFAULT_EQUIPMENT_URL = new URL('../data/equipment.json', import.meta.url)
  .href
const EQUIPMENT_SLOTS = ['weapon', 'armor', 'accessory'] as const
const COMBAT_STAT_NAMES = [
  'maxHp',
  'maxMp',
  'attack',
  'defense',
  'speed',
] as const

export type EquipmentSlot = (typeof EQUIPMENT_SLOTS)[number]

export interface EquipmentDefinition {
  id: string
  name: string
  description: string
  slot: EquipmentSlot
  bonuses: Partial<CombatStats>
}

export interface EquipmentInventory {
  items: Record<string, number>
  equipped: Record<EquipmentSlot, string | null>
}

export interface EquipmentInventoryItem extends EquipmentDefinition {
  quantity: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isEquipmentDefinition(value: unknown): value is EquipmentDefinition {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !isNonEmptyString(value.description) ||
    !EQUIPMENT_SLOTS.some((slot) => slot === value.slot) ||
    !isRecord(value.bonuses)
  ) {
    return false
  }

  const bonuses = Object.entries(value.bonuses)
  return (
    bonuses.length > 0 &&
    bonuses.every(
      ([stat, amount]) =>
        COMBAT_STAT_NAMES.some((name) => name === stat) &&
        typeof amount === 'number' &&
        Number.isSafeInteger(amount),
    )
  )
}

export function isEquipmentContent(
  value: unknown,
): value is EquipmentDefinition[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isEquipmentDefinition)
  ) {
    return false
  }
  const ids = new Set<string>()
  return value.every((item) => {
    if (ids.has(item.id)) return false
    ids.add(item.id)
    return true
  })
}

export function loadEquipment(
  url = DEFAULT_EQUIPMENT_URL,
): Promise<EquipmentDefinition[]> {
  return loadJsonContent(url, isEquipmentContent)
}

export function getEquipmentDefinitions(): EquipmentDefinition[] {
  if (!isEquipmentContent(equipmentContent)) {
    throw new Error('Invalid equipment content')
  }
  return equipmentContent
}

export function createEquipmentInventory(): EquipmentInventory {
  return {
    items: {},
    equipped: { weapon: null, armor: null, accessory: null },
  }
}

export function getWorldStateEquipment(state: WorldState): EquipmentInventory {
  return state.equipment ?? createEquipmentInventory()
}

export function setWorldStateEquipment(
  state: WorldState,
  inventory: EquipmentInventory,
  definitions: EquipmentDefinition[] = getEquipmentDefinitions(),
): WorldState {
  if (!isEquipmentInventory(inventory, definitions)) {
    throw new Error('Invalid equipment inventory')
  }
  return {
    ...state,
    equipment: {
      items: { ...inventory.items },
      equipped: { ...inventory.equipped },
    },
  }
}

function requireEquipment(
  definitions: EquipmentDefinition[],
  itemId: string,
): EquipmentDefinition {
  const item = definitions.find((candidate) => candidate.id === itemId)
  if (!item) throw new Error(`Unknown equipment item: ${itemId}`)
  return item
}

function validateInventory(
  inventory: EquipmentInventory,
  definitions: EquipmentDefinition[],
): void {
  for (const [itemId, quantity] of Object.entries(inventory.items)) {
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      throw new Error(`Invalid equipment quantity for ${itemId}`)
    }
    if (quantity > 0) requireEquipment(definitions, itemId)
  }
  for (const slot of EQUIPMENT_SLOTS) {
    const itemId = inventory.equipped[slot]
    if (itemId === null) continue
    const item = requireEquipment(definitions, itemId)
    if (item.slot !== slot || (inventory.items[itemId] ?? 0) < 1) {
      throw new Error(`Invalid equipped item for ${slot}`)
    }
  }
}

export function isEquipmentInventory(
  value: unknown,
  definitions = getEquipmentDefinitions(),
): value is EquipmentInventory {
  if (!isRecord(value) || !isRecord(value.items) || !isRecord(value.equipped)) {
    return false
  }

  const equipped = value.equipped
  if (
    !EQUIPMENT_SLOTS.every((slot) => slot in equipped) ||
    !Object.keys(equipped).every((slot) =>
      EQUIPMENT_SLOTS.some((allowedSlot) => allowedSlot === slot),
    ) ||
    !Object.values(equipped).every(
      (itemId) => itemId === null || isNonEmptyString(itemId),
    )
  ) {
    return false
  }

  const items: Record<string, number> = {}
  for (const [itemId, quantity] of Object.entries(value.items)) {
    if (
      !isNonEmptyString(itemId) ||
      typeof quantity !== 'number' ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0
    ) {
      return false
    }
    items[itemId] = quantity
  }

  const normalizedEquipped: Record<EquipmentSlot, string | null> = {
    weapon: typeof equipped.weapon === 'string' ? equipped.weapon : null,
    armor: typeof equipped.armor === 'string' ? equipped.armor : null,
    accessory:
      typeof equipped.accessory === 'string' ? equipped.accessory : null,
  }

  try {
    validateInventory({ items, equipped: normalizedEquipped }, definitions)
    return true
  } catch {
    return false
  }
}

function validateQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error('Equipment quantity must be a positive safe integer')
  }
}

export function addEquipment(
  inventory: EquipmentInventory,
  definitions: EquipmentDefinition[],
  itemId: string,
  quantity: number,
): EquipmentInventory {
  requireEquipment(definitions, itemId)
  validateQuantity(quantity)
  validateInventory(inventory, definitions)
  const nextQuantity = (inventory.items[itemId] ?? 0) + quantity
  if (!Number.isSafeInteger(nextQuantity)) {
    throw new Error(
      `Equipment quantity exceeds the safe integer range for ${itemId}`,
    )
  }
  return {
    ...inventory,
    items: { ...inventory.items, [itemId]: nextQuantity },
  }
}

export function removeEquipment(
  inventory: EquipmentInventory,
  definitions: EquipmentDefinition[],
  itemId: string,
  quantity: number,
): EquipmentInventory {
  requireEquipment(definitions, itemId)
  validateQuantity(quantity)
  validateInventory(inventory, definitions)
  const equippedCount = Object.values(inventory.equipped).filter(
    (equippedId) => equippedId === itemId,
  ).length
  const available = (inventory.items[itemId] ?? 0) - equippedCount
  if (available < quantity) {
    throw new Error(
      `Insufficient unequipped equipment for ${itemId}: ${quantity} required, ${available} available`,
    )
  }
  return {
    ...inventory,
    items: {
      ...inventory.items,
      [itemId]: inventory.items[itemId] - quantity,
    },
  }
}

export function equipItem(
  inventory: EquipmentInventory,
  definitions: EquipmentDefinition[],
  itemId: string,
): EquipmentInventory {
  const item = requireEquipment(definitions, itemId)
  validateInventory(inventory, definitions)
  if ((inventory.items[itemId] ?? 0) < 1) {
    throw new Error(`Equipment is not owned: ${itemId}`)
  }
  return {
    ...inventory,
    equipped: { ...inventory.equipped, [item.slot]: itemId },
  }
}

export function unequipItem(
  inventory: EquipmentInventory,
  slot: EquipmentSlot,
  definitions: EquipmentDefinition[],
): EquipmentInventory {
  validateInventory(inventory, definitions)
  return {
    ...inventory,
    equipped: { ...inventory.equipped, [slot]: null },
  }
}

export function getEquipmentItems(
  inventory: EquipmentInventory,
  definitions: EquipmentDefinition[],
): EquipmentInventoryItem[] {
  validateInventory(inventory, definitions)
  return definitions.flatMap((item) => {
    const quantity =
      (inventory.items[item.id] ?? 0) -
      Object.values(inventory.equipped).filter(
        (equippedId) => equippedId === item.id,
      ).length
    return quantity > 0 ? [{ ...item, quantity }] : []
  })
}

export function getCombatStatsWithEquipment(
  baseStats: CombatStats,
  inventory: EquipmentInventory,
  definitions: EquipmentDefinition[],
): CombatStats {
  validateInventory(inventory, definitions)
  if (
    COMBAT_STAT_NAMES.some((stat) => !Number.isSafeInteger(baseStats[stat])) ||
    baseStats.maxHp <= 0 ||
    baseStats.maxMp < 0 ||
    baseStats.attack < 0 ||
    baseStats.defense < 0 ||
    baseStats.speed < 0
  ) {
    throw new Error('Invalid base combat stats')
  }
  const result = { ...baseStats }
  for (const itemId of Object.values(inventory.equipped)) {
    if (!itemId) continue
    const bonuses = requireEquipment(definitions, itemId).bonuses
    for (const stat of COMBAT_STAT_NAMES) {
      result[stat] += bonuses[stat] ?? 0
    }
  }
  if (
    COMBAT_STAT_NAMES.some((stat) => !Number.isSafeInteger(result[stat])) ||
    result.maxHp <= 0 ||
    result.maxMp < 0 ||
    result.attack < 0 ||
    result.defense < 0 ||
    result.speed < 0
  ) {
    throw new Error('Equipment produces invalid combat stats')
  }
  return result
}

export function createEquippedCombatant(
  id: string,
  name: string,
  side: Combatant['side'],
  baseStats: CombatStats,
  abilities: CombatAbility[],
  inventory: EquipmentInventory,
  definitions: EquipmentDefinition[],
): Combatant {
  return createCombatant(
    id,
    name,
    side,
    getCombatStatsWithEquipment(baseStats, inventory, definitions),
    abilities,
  )
}
