import { describe, expect, it } from 'vitest'
import { createTitleMenuOptions } from './title-menu'

describe('createTitleMenuOptions', () => {
  it('disables Continue when no save exists', () => {
    const options = createTitleMenuOptions(false)

    expect(options).toEqual([
      { id: 'continue', label: 'Continue', disabled: true },
      { id: 'new-game', label: 'New Game', disabled: false },
    ])
  })

  it('allows Continue when a save exists', () => {
    expect(createTitleMenuOptions(true)[0]?.disabled).toBe(false)
  })
})
