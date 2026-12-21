export type EventHandler<T> = (payload: T) => void

export class EventBus<EventMap extends object> {
  private handlers = new Map<keyof EventMap, Set<EventHandler<never>>>()

  on<K extends keyof EventMap>(
    event: K,
    handler: EventHandler<EventMap[K]>,
  ): () => void {
    const eventHandlers = this.handlers.get(event) as
      Set<EventHandler<EventMap[K]>> | undefined
    const nextHandlers =
      eventHandlers ??
      (new Set<EventHandler<EventMap[K]>>() as Set<EventHandler<never>>)

    nextHandlers.add(handler as EventHandler<never>)
    this.handlers.set(event, nextHandlers)

    return () => this.off(event, handler)
  }

  off<K extends keyof EventMap>(
    event: K,
    handler: EventHandler<EventMap[K]>,
  ): void {
    const eventHandlers = this.handlers.get(event) as
      Set<EventHandler<EventMap[K]>> | undefined
    eventHandlers?.delete(handler as EventHandler<never>)
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const eventHandlers = this.handlers.get(event) as
      Set<EventHandler<EventMap[K]>> | undefined
    eventHandlers?.forEach((handler) => handler(payload))
  }
}
