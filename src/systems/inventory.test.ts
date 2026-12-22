import { afterEach, describe, expect, it, vi } from 'vitest'
import itemContent from '../data/items.json'
import {
  addItem,
  getInventoryItems,
  hasItem,
  isItemContent,
  loadItems,
  removeItem,
} from './inventory'
import { createDefaultWorldState } from './world-state'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function getItems() {
  if (!isItemContent(itemContent)) {
    throw new Error('Expected valid item fixture')
  }
  return itemContent
}

describe('inventory content', () => {
  it('validates and loads item definitions from JSON', async () => {
    expect(isItemContent(itemContent)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => itemContent,
      }),
    )
    await expect(loadItems('/items.json')).resolves.toEqual(itemContent)
  })

  it('rejects invalid item categories and duplicate item ids', () => {
    expect(
      isItemContent([
        {
          id: 'wire',
          name: 'Wire',
          description: 'A wire.',
          category: 'unknown',
        },
      ]),
    ).toBe(false)
    expect(
      isItemContent([
        {
          id: 'wire',
          name: 'Wire',
          description: 'A wire.',
          category: 'material',
        },
        {
          id: 'wire',
          name: 'Other wire',
          description: 'Another wire.',
          category: 'material',
        },
      ]),
    ).toBe(false)
  })
})

describe('inventory operations', () => {
  it('adds, lists, checks, and removes item quantities immutably', () => {
    const items = getItems()
    const wire = items.find((item) => item.id === 'copper-wire')
    if (!wire) throw new Error('Expected wire item fixture')

    const state = createDefaultWorldState()
    const added = addItem(state, items, 'copper-wire', 3)

    expect(state.inventory['copper-wire']).toBeUndefined()
    expect(hasItem(added, items, 'copper-wire', 3)).toBe(true)
    expect(getInventoryItems(added, items)).toEqual([{ ...wire, quantity: 3 }])

    const removed = removeItem(added, items, 'copper-wire', 2)
    expect(removed.inventory['copper-wire']).toBe(1)
    expect(added.inventory['copper-wire']).toBe(3)
  })

  it('rejects unknown items, invalid quantities, and insufficient removals', () => {
    const items = getItems()
    const state = createDefaultWorldState()

    expect(() => addItem(state, items, 'missing-item', 1)).toThrow(
      'Unknown inventory item',
    )
    expect(() => addItem(state, items, 'copper-wire', 0)).toThrow(
      'Inventory quantity must be a positive safe integer',
    )
    expect(() => removeItem(state, items, 'copper-wire', 1)).toThrow(
      'Insufficient inventory',
    )
    expect(() => hasItem(state, items, 'copper-wire', -1)).toThrow(
      'Inventory quantity must be a positive safe integer',
    )
  })

  it('rejects unknown items already present in world state', () => {
    const state = createDefaultWorldState()
    state.inventory['missing-item'] = 1

    expect(() => getInventoryItems(state, getItems())).toThrow(
      'Unknown inventory item',
    )
  })
})
