import { describe, expect, it } from 'vitest'
import { SceneKeys } from './scene-keys'

describe('SceneKeys', () => {
  it('defines the boot, preload, title, and map scene names', () => {
    expect(SceneKeys).toEqual({
      Boot: 'Boot',
      Preload: 'Preload',
      Title: 'Title',
      Map: 'Map',
    })
  })
})
