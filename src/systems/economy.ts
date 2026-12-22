import type { EconomyConfig, EconomyLedgerEntry } from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import type { WorldState } from './world-state.ts'

const DEFAULT_ECONOMY_URL = new URL('../data/economy.json', import.meta.url)
  .href

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

export function isEconomyConfig(value: unknown): value is EconomyConfig {
  return (
    isRecord(value) &&
    isPositiveSafeInteger(value.rentAmount) &&
    isPositiveSafeInteger(value.firstRentDay) &&
    isPositiveSafeInteger(value.rentIntervalDays)
  )
}

export function loadEconomyConfig(
  url = DEFAULT_ECONOMY_URL,
): Promise<EconomyConfig> {
  return loadJsonContent(url, isEconomyConfig)
}

function validateEconomyConfig(config: EconomyConfig): void {
  if (!isEconomyConfig(config)) {
    throw new Error('Invalid economy configuration')
  }
}

function validateDay(day: number): void {
  if (!isPositiveSafeInteger(day)) {
    throw new Error('Real-World day must be a positive safe integer')
  }
}

export function getNextRentDeadlineDay(
  state: WorldState,
  config: EconomyConfig,
): number {
  validateEconomyConfig(config)
  validateDay(state.realWorldTime.day)

  const paidDeadlines = new Set(
    state.economy.ledger.flatMap((entry) =>
      entry.type === 'rent' ? [entry.dueDay] : [],
    ),
  )
  let dueDay = config.firstRentDay
  while (paidDeadlines.has(dueDay)) {
    const nextDueDay = dueDay + config.rentIntervalDays
    if (!Number.isSafeInteger(nextDueDay)) {
      throw new Error('Next rent deadline exceeds the safe integer range')
    }
    dueDay = nextDueDay
  }
  return dueDay
}

export function settleRentDeadlines(
  state: WorldState,
  config: EconomyConfig,
): WorldState {
  validateEconomyConfig(config)
  validateDay(state.realWorldTime.day)
  if (
    !Number.isSafeInteger(state.economy.balance) ||
    state.economy.balance < 0
  ) {
    throw new Error('Invalid economy balance')
  }

  let nextState = state
  for (
    let dueDay = config.firstRentDay;
    dueDay <= state.realWorldTime.day;
    dueDay += config.rentIntervalDays
  ) {
    if (
      nextState.economy.ledger.some(
        (entry) => entry.type === 'rent' && entry.dueDay === dueDay,
      )
    ) {
      continue
    }

    if (nextState.economy.balance < config.rentAmount) {
      throw new Error(
        `Rent reserve not met for day ${dueDay}: ${config.rentAmount} required, ${nextState.economy.balance} available`,
      )
    }

    const balance = nextState.economy.balance - config.rentAmount
    const id = JSON.stringify(['rent', dueDay])
    const entry: EconomyLedgerEntry = {
      id,
      type: 'rent',
      day: state.realWorldTime.day,
      dueDay,
      amount: -config.rentAmount,
    }
    nextState = {
      ...nextState,
      economy: {
        balance,
        ledger: [...nextState.economy.ledger, entry],
      },
    }

    if (!Number.isSafeInteger(dueDay + config.rentIntervalDays)) break
  }
  return nextState
}
