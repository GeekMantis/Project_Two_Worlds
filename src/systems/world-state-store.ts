import { EventBus } from './event-bus.ts'
import {
  changeWorldStateInventory,
  createDefaultWorldState,
  setWorldStateFlag,
  travelToWorld,
  type WorldId,
  type WorldState,
} from './world-state.ts'

export interface WorldStateEvents {
  worldChanged: { state: WorldState }
  flagChanged: { state: WorldState; flag: string; value: boolean }
  inventoryChanged: {
    state: WorldState
    itemId: string
    quantity: number
  }
}

export class WorldStateStore {
  readonly events = new EventBus<WorldStateEvents>()
  state: WorldState

  constructor(initialState = createDefaultWorldState()) {
    this.state = initialState
  }

  travel(destination: WorldId): void {
    this.state = travelToWorld(this.state, destination)
    this.events.emit('worldChanged', { state: this.state })
  }

  setFlag(flag: string, value: boolean): void {
    this.state = setWorldStateFlag(this.state, flag, value)
    this.events.emit('flagChanged', { state: this.state, flag, value })
  }

  changeInventory(itemId: string, change: number): void {
    this.state = changeWorldStateInventory(this.state, itemId, change)
    this.events.emit('inventoryChanged', {
      state: this.state,
      itemId,
      quantity: this.state.inventory[itemId] ?? 0,
    })
  }
}
