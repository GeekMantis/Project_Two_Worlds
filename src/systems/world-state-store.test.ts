import { describe, expect, it, vi } from 'vitest'
import { WorldStateStore } from './world-state-store'

describe('WorldStateStore', () => {
  it('publishes world, flag, and inventory events', () => {
    const store = new WorldStateStore()
    const worldHandler = vi.fn()
    const flagHandler = vi.fn()
    const inventoryHandler = vi.fn()

    store.events.on('worldChanged', worldHandler)
    store.events.on('flagChanged', flagHandler)
    store.events.on('inventoryChanged', inventoryHandler)

    store.travel('asterra')
    store.setFlag('portal_open', true)
    store.changeInventory('repair-kit', 2)

    expect(store.state.currentWorld).toBe('asterra')
    expect(worldHandler).toHaveBeenCalledOnce()
    expect(flagHandler).toHaveBeenCalledWith(
      expect.objectContaining({ flag: 'portal_open', value: true }),
    )
    expect(inventoryHandler).toHaveBeenCalledWith(
      expect.objectContaining({ itemId: 'repair-kit', quantity: 2 }),
    )
  })
})
