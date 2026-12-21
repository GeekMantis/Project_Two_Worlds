export type WorldId = 'real-world' | 'asterra'

export interface WorldState {
  currentWorld: WorldId
  realWorldTime: {
    day: number
    period: 'morning' | 'afternoon' | 'evening' | 'night'
  }
  player: {
    skills: Record<string, number>
  }
  inventory: Record<string, number>
  relationships: Record<string, number>
  clues: string[]
  flags: Record<string, boolean>
}

export function createDefaultWorldState(): WorldState {
  return {
    currentWorld: 'real-world',
    realWorldTime: {
      day: 1,
      period: 'morning',
    },
    player: {
      skills: {},
    },
    inventory: {},
    relationships: {},
    clues: [],
    flags: {},
  }
}

export function setWorldStateFlag(
  state: WorldState,
  flag: string,
  value: boolean,
): WorldState {
  return {
    ...state,
    flags: {
      ...state.flags,
      [flag]: value,
    },
  }
}

export function changeWorldStateInventory(
  state: WorldState,
  itemId: string,
  change: number,
): WorldState {
  const quantity = Math.max(0, (state.inventory[itemId] ?? 0) + change)
  return {
    ...state,
    inventory: {
      ...state.inventory,
      [itemId]: quantity,
    },
  }
}
