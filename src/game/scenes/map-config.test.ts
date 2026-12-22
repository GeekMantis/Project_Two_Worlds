import { describe, expect, it } from 'vitest'
import { REAL_WORLD_MAP_CONFIG } from './map-config'

describe('REAL_WORLD_MAP_CONFIG', () => {
  it('matches the 16-pixel Real-World neighborhood map', () => {
    expect(REAL_WORLD_MAP_CONFIG).toEqual({
      key: 'real-world-neighborhood',
      tilesetKey: 'neighborhood-tiles',
      tilesetName: 'neighborhood-tiles',
      layerName: 'Ground',
      tileWidth: 16,
      tileHeight: 16,
      width: 40,
      height: 24,
      collisionGids: [2, 5],
      playerStart: {
        x: 376,
        y: 256,
      },
      camera: {
        width: 320,
        height: 180,
      },
    })
  })
})
