import {
  ITEM_CATEGORIES,
  type ItemCategory,
  type ItemDefinition,
} from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import { changeWorldStateInventory, type WorldState } from './world-state.ts'

const DEFAULT_ITEMS_URL = new URL('../data/items.json', import.meta.url).href

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isItemCategory(value: unknown): value is ItemCategory {
  return ITEM_CATEGORIES.some((category) => category === value)
}

function isItemDefinition(value: unknown): value is ItemDefinition {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isNonEmptyString(value.description) &&
    isItemCategory(value.category)
  )
}

export function isItemContent(value: unknown): value is ItemDefinition[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isItemDefinition)
  ) {
    return false
  }

  const itemIds = new Set<string>()
  return value.every((item: ItemDefinition) => {
    if (itemIds.has(item.id)) return false
    itemIds.add(item.id)
    return true
  })
}

export function loadItems(url = DEFAULT_ITEMS_URL): Promise<ItemDefinition[]> {
  return loadJsonContent(url, isItemContent)
}

export interface InventoryItem extends ItemDefinition {
  quantity: number
}

function requireItem(items: ItemDefinition[], itemId: string): ItemDefinition {
  const item = items.find((candidate) => candidate.id === itemId)
  if (!item) throw new Error(`Unknown inventory item: ${itemId}`)
  return item
}

function validateQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error('Inventory quantity must be a positive safe integer')
  }
}

function getItemQuantity(state: WorldState, itemId: string): number {
  const quantity = state.inventory[itemId] ?? 0
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new Error(`Invalid inventory quantity for ${itemId}`)
  }
  return quantity
}

export function getInventoryItems(
  state: WorldState,
  items: ItemDefinition[],
): InventoryItem[] {
  const itemIds = new Set(items.map((item) => item.id))
  for (const [itemId, quantity] of Object.entries(state.inventory)) {
    getItemQuantity(state, itemId)
    if (quantity > 0 && !itemIds.has(itemId)) {
      throw new Error(`Unknown inventory item: ${itemId}`)
    }
  }

  return items.flatMap((item) => {
    const quantity = getItemQuantity(state, item.id)
    return quantity > 0 ? [{ ...item, quantity }] : []
  })
}

export function addItem(
  state: WorldState,
  items: ItemDefinition[],
  itemId: string,
  quantity: number,
): WorldState {
  requireItem(items, itemId)
  validateQuantity(quantity)
  return changeWorldStateInventory(state, itemId, quantity)
}

export function removeItem(
  state: WorldState,
  items: ItemDefinition[],
  itemId: string,
  quantity: number,
): WorldState {
  requireItem(items, itemId)
  validateQuantity(quantity)

  const currentQuantity = getItemQuantity(state, itemId)
  if (currentQuantity < quantity) {
    throw new Error(
      `Insufficient inventory for ${itemId}: ${quantity} required, ${currentQuantity} available`,
    )
  }
  return changeWorldStateInventory(state, itemId, -quantity)
}

export function hasItem(
  state: WorldState,
  items: ItemDefinition[],
  itemId: string,
  quantity = 1,
): boolean {
  requireItem(items, itemId)
  validateQuantity(quantity)
  return getItemQuantity(state, itemId) >= quantity
}
