import { describe, expect, it } from 'vitest'
import {
  adjustMasterVolume,
  DEFAULT_GAME_SETTINGS,
  loadGameSettings,
  saveGameSettings,
} from './settings'

function createStorage(initialValue: string | null = null) {
  let value = initialValue
  return {
    getItem: () => value,
    setItem: (_key: string, nextValue: string) => {
      value = nextValue
    },
    removeItem: () => {
      value = null
    },
  }
}

describe('game settings', () => {
  it('uses default settings when no value has been saved', () => {
    expect(loadGameSettings(createStorage())).toEqual(DEFAULT_GAME_SETTINGS)
  })

  it('persists and reloads the master volume', () => {
    const storage = createStorage()
    const settings = {
      ...DEFAULT_GAME_SETTINGS,
      masterVolume: 0.6,
      highContrast: true,
      reducedMotion: true,
    }
    saveGameSettings(storage, settings)

    expect(loadGameSettings(storage)).toEqual(settings)
  })

  it('fills accessibility defaults when loading earlier saved settings', () => {
    expect(loadGameSettings(createStorage('{"masterVolume":0.4}'))).toEqual({
      ...DEFAULT_GAME_SETTINGS,
      masterVolume: 0.4,
    })
  })

  it('rejects invalid saved settings', () => {
    expect(() => loadGameSettings(createStorage('{"masterVolume":2}'))).toThrow(
      'Invalid saved game settings',
    )
    expect(() =>
      loadGameSettings(createStorage('{"masterVolume":0.5,"largeText":"yes"}')),
    ).toThrow('Invalid saved game settings')
  })

  it('adjusts volume in tenths and clamps it to the supported range', () => {
    expect(adjustMasterVolume(0.5, 1)).toBe(0.6)
    expect(adjustMasterVolume(1, 1)).toBe(1)
    expect(adjustMasterVolume(0, -1)).toBe(0)
  })
})
