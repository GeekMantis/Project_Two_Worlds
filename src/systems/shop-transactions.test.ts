import { describe, expect, it } from 'vitest'
import itemContent from '../data/items.json'
import shopContent from '../data/shops.json'
import { isItemContent } from './inventory'
import { deserializeWorldState, serializeWorldState } from './save-state'
import { buyShopItem, sellShopItem } from './shop-transactions'
import { isShopContent } from './shops'
import { createDefaultWorldState } from './world-state'

function getShop() {
  if (!isShopContent(shopContent)) {
    throw new Error('Expected valid shop fixture')
  }
  const shop = shopContent[0]
  if (!shop) throw new Error('Expected a shop fixture')
  return shop
}

function getItems() {
  if (!isItemContent(itemContent)) {
    throw new Error('Expected valid item fixture')
  }
  return itemContent
}

describe('shop transactions', () => {
  it('buys items by deducting funds and stock and recording the purchase', () => {
    const state = createDefaultWorldState()
    state.economy.balance = 250

    const purchased = buyShopItem(state, getShop(), getItems(), 'repair-kit', 2)

    expect(purchased.economy.balance).toBe(10)
    expect(purchased.inventory['repair-kit']).toBe(2)
    expect(purchased.shopStock['old-town-general']?.['repair-kit']).toBe(0)
    expect(purchased.economy.ledger).toEqual([
      {
        id: JSON.stringify([
          'shop',
          'purchase',
          1,
          'old-town-general',
          'repair-kit',
          0,
        ]),
        type: 'purchase',
        day: 1,
        shopId: 'old-town-general',
        itemId: 'repair-kit',
        quantity: 2,
        amount: -240,
      },
    ])
    expect(state.economy.balance).toBe(250)
    expect(state.inventory).toEqual({})
  })

  it('sells items by adding funds and stock and recording the sale', () => {
    const state = createDefaultWorldState()
    state.inventory['copper-wire'] = 3

    const sold = sellShopItem(state, getShop(), getItems(), 'copper-wire', 2)

    expect(sold.economy.balance).toBe(10)
    expect(sold.inventory['copper-wire']).toBe(1)
    expect(sold.shopStock['old-town-general']?.['copper-wire']).toBe(7)
    expect(sold.economy.ledger[0]).toMatchObject({
      type: 'sale',
      shopId: 'old-town-general',
      itemId: 'copper-wire',
      quantity: 2,
      amount: 10,
    })
  })

  it('rejects purchases without funds or enough stock without mutating state', () => {
    const shop = getShop()
    const items = getItems()
    const poorState = createDefaultWorldState()
    const limitedState = createDefaultWorldState()
    limitedState.economy.balance = 1000

    expect(() => buyShopItem(poorState, shop, items, 'repair-kit')).toThrow(
      'Insufficient funds',
    )
    expect(() =>
      buyShopItem(limitedState, shop, items, 'repair-kit', 3),
    ).toThrow('Insufficient shop stock')
    expect(poorState.economy).toEqual({ balance: 0, ledger: [] })
    expect(poorState.shopStock).toEqual({})
    expect(limitedState.inventory).toEqual({})
  })

  it('rejects invalid quantities, unsold items, and insufficient player inventory', () => {
    const shop = getShop()
    const items = getItems()
    const state = createDefaultWorldState()
    state.economy.balance = 1000

    expect(() => buyShopItem(state, shop, items, 'repair-kit', 0)).toThrow(
      'Transaction quantity must be a positive safe integer',
    )
    expect(() => buyShopItem(state, shop, items, 'shift-note')).toThrow(
      'Item is not sold by shop',
    )
    expect(() => sellShopItem(state, shop, items, 'copper-wire')).toThrow(
      'Insufficient inventory for copper-wire',
    )
    expect(state.economy.balance).toBe(1000)
    expect(state.shopStock).toEqual({})
  })

  it('persists purchase and sale ledger entries in saved games', () => {
    const state = createDefaultWorldState()
    state.economy.balance = 260
    const purchased = buyShopItem(state, getShop(), getItems(), 'repair-kit')
    const sold = sellShopItem(purchased, getShop(), getItems(), 'repair-kit')

    expect(deserializeWorldState(serializeWorldState(sold))).toEqual(sold)
  })
})
