import { afterEach, describe, expect, it, vi } from 'vitest'
import itemContent from '../data/items.json'
import shopContent from '../data/shops.json'
import { isItemContent } from './inventory'
import {
  changeShopStock,
  getShopInventory,
  isShopContent,
  loadShops,
} from './shops'
import { createDefaultWorldState } from './world-state'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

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

describe('shop content', () => {
  it('validates and loads shop inventory from JSON', async () => {
    expect(isShopContent(shopContent)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => shopContent,
      }),
    )
    await expect(loadShops('/shops.json')).resolves.toEqual(shopContent)
  })

  it('rejects invalid stock, prices, and duplicate entries', () => {
    const shop = getShop()
    expect(
      isShopContent([
        {
          ...shop,
          inventory: [{ ...shop.inventory[0], stock: -1 }],
        },
      ]),
    ).toBe(false)
    expect(
      isShopContent([
        {
          ...shop,
          inventory: [shop.inventory[0], { ...shop.inventory[0], buyPrice: 0 }],
        },
      ]),
    ).toBe(false)
  })
})

describe('shop inventory', () => {
  it('lists catalog items with initial stock and prices', () => {
    const listings = getShopInventory(
      createDefaultWorldState(),
      getShop(),
      getItems(),
    )

    expect(listings[0]).toMatchObject({
      id: 'repair-kit',
      stock: 2,
      buyPrice: 120,
      sellPrice: 60,
    })
  })

  it('changes persistent shop stock immutably and preserves sold-out stock', () => {
    const shop = getShop()
    const state = createDefaultWorldState()
    const decremented = changeShopStock(state, shop, 'repair-kit', -2)
    const restocked = changeShopStock(decremented, shop, 'repair-kit', 3)

    expect(state.shopStock).toEqual({})
    expect(getShopInventory(decremented, shop, getItems())[0]?.stock).toBe(0)
    expect(getShopInventory(restocked, shop, getItems())[0]?.stock).toBe(3)
  })

  it('rejects unknown items, negative stock, and invalid changes', () => {
    const shop = getShop()
    const state = createDefaultWorldState()

    expect(() => changeShopStock(state, shop, 'missing-item', -1)).toThrow(
      'Item is not sold by shop',
    )
    expect(() => changeShopStock(state, shop, 'repair-kit', -3)).toThrow(
      'Insufficient shop stock',
    )
    expect(() => changeShopStock(state, shop, 'repair-kit', 0)).toThrow(
      'Shop stock change must be a nonzero safe integer',
    )
    expect(() =>
      getShopInventory(
        state,
        shop,
        getItems().filter((item) => item.id !== 'repair-kit'),
      ),
    ).toThrow('Unknown inventory item: repair-kit')
  })
})
