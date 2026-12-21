import { describe, expect, it } from 'vitest'
import { createGameShellMarkup } from './game-shell'

describe('createGameShellMarkup', () => {
  it('renders the Project Two Worlds foundation shell', () => {
    const markup = createGameShellMarkup()

    expect(markup).toContain('Project Two Worlds')
    expect(markup).toContain('16-bit RPG foundation')
    expect(markup).toContain('aria-label="Project Two Worlds"')
  })
})
