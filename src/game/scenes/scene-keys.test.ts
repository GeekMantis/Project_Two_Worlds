import { describe, expect, it } from 'vitest'
import { SceneKeys } from './scene-keys'

describe('SceneKeys', () => {
  it('defines all engine scene names', () => {
    expect(SceneKeys).toEqual({
      Boot: 'Boot',
      Preload: 'Preload',
      Title: 'Title',
      CharacterCreation: 'CharacterCreation',
      Map: 'Map',
      Pause: 'Pause',
    })
  })
})
