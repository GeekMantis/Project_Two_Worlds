import type {
  ItemDefinition,
  ShopDefinition,
  ShopInventoryEntry,
} from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import type { WorldState } from './world-state.ts'

const DEFAULT_SHOPS_URL = new URL('../data/shops.json', import.meta.url).href

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isNonnegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isShopInventoryEntry(value: unknown): value is ShopInventoryEntry {
  return (
    isRecord(value) &&
    isNonEmptyString(value.itemId) &&
    isNonnegativeSafeInteger(value.stock) &&
    isPositiveSafeInteger(value.buyPrice) &&
    isPositiveSafeInteger(value.sellPrice)
  )
}

function isShop(value: unknown): value is ShopDefinition {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !Array.isArray(value.inventory) ||
    value.inventory.length === 0 ||
    !value.inventory.every(isShopInventoryEntry)
  ) {
    return false
  }

  const itemIds = new Set<string>()
  return value.inventory.every((entry: ShopInventoryEntry) => {
    if (itemIds.has(entry.itemId)) return false
    itemIds.add(entry.itemId)
    return true
  })
}

export function isShopContent(value: unknown): value is ShopDefinition[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isShop)) {
    return false
  }

  const shopIds = new Set<string>()
  return value.every((shop: ShopDefinition) => {
    if (shopIds.has(shop.id)) return false
    shopIds.add(shop.id)
    return true
  })
}

export function loadShops(url = DEFAULT_SHOPS_URL): Promise<ShopDefinition[]> {
  return loadJsonContent(url, isShopContent)
}

export interface ShopListing extends ItemDefinition {
  stock: number
  buyPrice: number
  sellPrice: number
}

function requireShopEntry(
  shop: ShopDefinition,
  itemId: string,
): ShopInventoryEntry {
  const entry = shop.inventory.find((candidate) => candidate.itemId === itemId)
  if (!entry) {
    throw new Error(`Item is not sold by shop ${shop.id}: ${itemId}`)
  }
  return entry
}

export function getShopInventory(
  state: WorldState,
  shop: ShopDefinition,
  items: ItemDefinition[],
): ShopListing[] {
  const shopItemIds = new Set(shop.inventory.map((entry) => entry.itemId))
  for (const itemId of Object.keys(state.shopStock[shop.id] ?? {})) {
    if (!shopItemIds.has(itemId)) {
      throw new Error(`Unknown shop item ${itemId} in shop ${shop.id}`)
    }
  }

  return shop.inventory.map((entry) => {
    const item = items.find((candidate) => candidate.id === entry.itemId)
    if (!item) throw new Error(`Unknown inventory item: ${entry.itemId}`)

    const stock = state.shopStock[shop.id]?.[entry.itemId] ?? entry.stock
    if (!isNonnegativeSafeInteger(stock)) {
      throw new Error(`Invalid shop stock for ${shop.id}/${entry.itemId}`)
    }

    return {
      ...item,
      stock,
      buyPrice: entry.buyPrice,
      sellPrice: entry.sellPrice,
    }
  })
}

export function changeShopStock(
  state: WorldState,
  shop: ShopDefinition,
  itemId: string,
  change: number,
): WorldState {
  if (!Number.isSafeInteger(change) || change === 0) {
    throw new Error('Shop stock change must be a nonzero safe integer')
  }
  const entry = requireShopEntry(shop, itemId)
  const currentStock = state.shopStock[shop.id]?.[itemId] ?? entry.stock
  if (!isNonnegativeSafeInteger(currentStock)) {
    throw new Error(`Invalid shop stock for ${shop.id}/${itemId}`)
  }

  const nextStock = currentStock + change
  if (!Number.isSafeInteger(nextStock) || nextStock < 0) {
    throw new Error(`Insufficient shop stock for ${shop.id}/${itemId}`)
  }

  return {
    ...state,
    shopStock: {
      ...state.shopStock,
      [shop.id]: {
        ...state.shopStock[shop.id],
        [itemId]: nextStock,
      },
    },
  }
}
