import { describe, expect, it, vi } from 'vitest'
import { EventBus } from './event-bus'

interface TestEvents {
  changed: { value: number }
  cleared: undefined
}

describe('EventBus', () => {
  it('emits typed events to subscribed handlers', () => {
    const bus = new EventBus<TestEvents>()
    const handler = vi.fn()

    bus.on('changed', handler)
    bus.emit('changed', { value: 3 })

    expect(handler).toHaveBeenCalledWith({ value: 3 })
  })

  it('returns a subscription removal function', () => {
    const bus = new EventBus<TestEvents>()
    const handler = vi.fn()
    const unsubscribe = bus.on('changed', handler)

    unsubscribe()
    bus.emit('changed', { value: 5 })

    expect(handler).not.toHaveBeenCalled()
  })
})
