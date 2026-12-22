import { afterEach, describe, expect, it, vi } from 'vitest'
import economyContent from '../data/economy.json'
import {
  getNextRentDeadlineDay,
  isEconomyConfig,
  loadEconomyConfig,
  settleRentDeadlines,
} from './economy'
import { createDefaultWorldState } from './world-state'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function getEconomyConfig() {
  if (!isEconomyConfig(economyContent)) {
    throw new Error('Expected valid economy fixture')
  }
  return economyContent
}

describe('economy configuration', () => {
  it('validates and loads rent deadlines from JSON', async () => {
    expect(isEconomyConfig(economyContent)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => economyContent,
      }),
    )
    await expect(loadEconomyConfig('/economy.json')).resolves.toEqual(
      economyContent,
    )
  })

  it('rejects invalid rent values', () => {
    expect(
      isEconomyConfig({
        rentAmount: -10,
        firstRentDay: 28,
        rentIntervalDays: 28,
      }),
    ).toBe(false)
  })
})

describe('rent deadlines', () => {
  it('identifies the first unpaid deadline and advances after payment', () => {
    const config = getEconomyConfig()
    const state = {
      ...createDefaultWorldState(),
      realWorldTime: { day: 28, period: 'morning' as const },
      economy: { balance: 200, ledger: [] },
    }

    expect(getNextRentDeadlineDay(state, config)).toBe(28)
    const paid = settleRentDeadlines(state, config)
    expect(paid.economy.balance).toBe(50)
    expect(paid.economy.ledger).toEqual([
      {
        id: JSON.stringify(['rent', 28]),
        type: 'rent',
        day: 28,
        dueDay: 28,
        amount: -150,
      },
    ])
    expect(getNextRentDeadlineDay(paid, config)).toBe(56)
    expect(settleRentDeadlines(paid, config)).toBe(paid)
  })

  it('settles every elapsed deadline in order', () => {
    const config = getEconomyConfig()
    const state = {
      ...createDefaultWorldState(),
      realWorldTime: { day: 56, period: 'morning' as const },
      economy: { balance: 300, ledger: [] },
    }
    const paid = settleRentDeadlines(state, config)

    expect(paid.economy.balance).toBe(0)
    expect(paid.economy.ledger.map((entry) => entry.type)).toEqual([
      'rent',
      'rent',
    ])
    expect(getNextRentDeadlineDay(paid, config)).toBe(84)
  })

  it('rejects rent settlement when the reserve is insufficient', () => {
    const state = {
      ...createDefaultWorldState(),
      realWorldTime: { day: 28, period: 'morning' as const },
      economy: { balance: 149, ledger: [] },
    }

    expect(() => settleRentDeadlines(state, getEconomyConfig())).toThrow(
      'Rent reserve not met for day 28',
    )
    expect(state.economy.balance).toBe(149)
    expect(state.economy.ledger).toEqual([])
  })

  it('rejects invalid economy balances during rent settlement', () => {
    const state = {
      ...createDefaultWorldState(),
      realWorldTime: { day: 28, period: 'morning' as const },
      economy: { balance: Number.NaN, ledger: [] },
    }

    expect(() => settleRentDeadlines(state, getEconomyConfig())).toThrow(
      'Invalid economy balance',
    )
  })

  it('leaves state unchanged before the first due day', () => {
    const state = createDefaultWorldState()
    expect(settleRentDeadlines(state, getEconomyConfig())).toBe(state)
  })
})
