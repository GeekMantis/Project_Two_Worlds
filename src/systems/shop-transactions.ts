import type {
  EconomyLedgerEntry,
  ItemDefinition,
  ShopDefinition,
} from '../types/content.ts'
import { addItem, removeItem } from './inventory.ts'
import { changeShopStock, getShopInventory } from './shops.ts'
import type { WorldState } from './world-state.ts'

type ShopTransactionType = 'purchase' | 'sale'

function validateTransactionState(state: WorldState): void {
  if (
    !Number.isSafeInteger(state.economy.balance) ||
    state.economy.balance < 0
  ) {
    throw new Error('Invalid economy balance')
  }
  if (!Array.isArray(state.economy.ledger)) {
    throw new Error('Invalid economy ledger')
  }
  if (
    !Number.isSafeInteger(state.realWorldTime.day) ||
    state.realWorldTime.day < 1
  ) {
    throw new Error('Real-World day must be a positive safe integer')
  }
}

function validateQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error('Transaction quantity must be a positive safe integer')
  }
}

function requireListing(
  state: WorldState,
  shop: ShopDefinition,
  items: ItemDefinition[],
  itemId: string,
) {
  const listing = getShopInventory(state, shop, items).find(
    (candidate) => candidate.id === itemId,
  )
  if (!listing) {
    throw new Error(`Item is not sold by shop ${shop.id}: ${itemId}`)
  }
  return listing
}

function getTransactionAmount(price: number, quantity: number): number {
  const amount = price * quantity
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error('Transaction amount exceeds the safe integer range')
  }
  return amount
}

function recordTransaction(
  state: WorldState,
  type: ShopTransactionType,
  shopId: string,
  itemId: string,
  quantity: number,
  amount: number,
): WorldState {
  const entry: EconomyLedgerEntry = {
    id: JSON.stringify([
      'shop',
      type,
      state.realWorldTime.day,
      shopId,
      itemId,
      state.economy.ledger.length,
    ]),
    type,
    day: state.realWorldTime.day,
    shopId,
    itemId,
    quantity,
    amount,
  }
  const balance = state.economy.balance + amount
  if (!Number.isSafeInteger(balance) || balance < 0) {
    throw new Error('Economy balance exceeds the safe integer range')
  }
  return {
    ...state,
    economy: {
      balance,
      ledger: [...state.economy.ledger, entry],
    },
  }
}

export function buyShopItem(
  state: WorldState,
  shop: ShopDefinition,
  items: ItemDefinition[],
  itemId: string,
  quantity = 1,
): WorldState {
  validateTransactionState(state)
  validateQuantity(quantity)
  const listing = requireListing(state, shop, items, itemId)
  if (listing.stock < quantity) {
    throw new Error(
      `Insufficient shop stock for ${shop.id}/${itemId}: ${quantity} required, ${listing.stock} available`,
    )
  }

  const amount = getTransactionAmount(listing.buyPrice, quantity)
  if (state.economy.balance < amount) {
    throw new Error(
      `Insufficient funds: ${amount} required, ${state.economy.balance} available`,
    )
  }

  const withStock = changeShopStock(state, shop, itemId, -quantity)
  const withItem = addItem(withStock, items, itemId, quantity)
  return recordTransaction(
    withItem,
    'purchase',
    shop.id,
    itemId,
    quantity,
    -amount,
  )
}

export function sellShopItem(
  state: WorldState,
  shop: ShopDefinition,
  items: ItemDefinition[],
  itemId: string,
  quantity = 1,
): WorldState {
  validateTransactionState(state)
  validateQuantity(quantity)
  const listing = requireListing(state, shop, items, itemId)
  const amount = getTransactionAmount(listing.sellPrice, quantity)
  const balance = state.economy.balance + amount
  if (!Number.isSafeInteger(balance)) {
    throw new Error('Economy balance exceeds the safe integer range')
  }

  const withoutItem = removeItem(state, items, itemId, quantity)
  const withStock = changeShopStock(withoutItem, shop, itemId, quantity)
  return recordTransaction(withStock, 'sale', shop.id, itemId, quantity, amount)
}
