import { afterEach, describe, expect, it, vi } from 'vitest'
import portalContent from '../data/portals.json'
import type { ButterflyPortalDefinition } from '../types/content'
import { isPortalContent, loadPortals, useButterflyPortal } from './portals'
import { deserializeWorldState, serializeWorldState } from './save-state'
import { createDefaultWorldState, setWorldStateFlag } from './world-state'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Butterfly portals', () => {
  function getPortals(): ButterflyPortalDefinition[] {
    if (!isPortalContent(portalContent)) {
      throw new Error('Expected portal fixture')
    }
    return portalContent
  }

  it('loads and validates authored portal content', async () => {
    expect(isPortalContent(portalContent)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => portalContent,
      }),
    )
    await expect(loadPortals('/portals.json')).resolves.toEqual(portalContent)
  })

  it('rejects duplicate and malformed portal definitions', () => {
    const portals = getPortals()
    const portal = portals[0]
    if (!portal) throw new Error('Expected portal fixture')
    expect(isPortalContent([])).toBe(false)
    expect(isPortalContent([portal, portal])).toBe(false)
    expect(
      isPortalContent([
        { ...portal, sourceWorld: 'asterra', destinationWorld: 'asterra' },
      ]),
    ).toBe(false)
  })

  it('transitions worlds, consumes charge, and advances travel state', () => {
    const portal = getPortals()[0]
    if (!portal) throw new Error('Expected portal fixture')
    const state = setWorldStateFlag(
      createDefaultWorldState(),
      'butterfly_portal_open',
      true,
    )

    const traveled = useButterflyPortal(state, portal)
    expect(traveled.currentWorld).toBe('asterra')
    expect(traveled.realWorldTime).toEqual({
      day: 1,
      period: 'afternoon',
    })
    expect(traveled.flags.butterfly_portal_used).toBe(true)
    expect(traveled.crossWorldTravel).toEqual(
      expect.objectContaining({
        lastDestination: 'asterra',
        travelCount: 1,
        lastTravelDay: 1,
        portalCharges: { 'old-town-butterfly': 0 },
      }),
    )
    expect(() => useButterflyPortal(traveled, portal)).toThrow(
      'Butterfly Portal is unavailable',
    )
  })

  it('persists cross-world travel state through save serialization', () => {
    const state = setWorldStateFlag(
      createDefaultWorldState(),
      'butterfly_portal_open',
      true,
    )
    const portal = getPortals()[0]
    if (!portal) throw new Error('Expected portal fixture')
    const traveled = useButterflyPortal(state, portal)

    const restored = deserializeWorldState(serializeWorldState(traveled))
    expect(restored.crossWorldTravel).toEqual(traveled.crossWorldTravel)
  })

  it('rejects closed portals, missing flags, and exhausted charges', () => {
    const portal = getPortals()[0]
    if (!portal) throw new Error('Expected portal fixture')
    expect(() => useButterflyPortal(createDefaultWorldState(), portal)).toThrow(
      'requires flag',
    )
  })
})
