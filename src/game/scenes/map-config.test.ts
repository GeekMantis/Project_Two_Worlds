import { describe, expect, it } from 'vitest'
import { TEST_MAP_CONFIG } from './map-config'

describe('TEST_MAP_CONFIG', () => {
  it('matches the 16-pixel Tiled test map', () => {
    expect(TEST_MAP_CONFIG).toEqual({
      key: 'test-neighborhood',
      tilesetKey: 'test-tiles',
      tilesetName: 'test-tiles',
      layerName: 'Ground',
      tileWidth: 16,
      tileHeight: 16,
      camera: {
        width: 320,
        height: 180,
      },
    })
  })
})
