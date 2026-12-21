import { describe, expect, it } from 'vitest'
import { createGameConfig } from './game-config'

describe('createGameConfig', () => {
  it('uses the GDD 320x180 pixel-art configuration', () => {
    const config = createGameConfig('app')

    expect(config.parent).toBe('app')
    expect(config.width).toBe(320)
    expect(config.height).toBe(180)
    expect(config.pixelArt).toBe(true)
    expect(config.roundPixels).toBe(true)
  })
})
