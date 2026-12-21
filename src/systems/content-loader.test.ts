import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadJsonContent } from './content-loader'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('loadJsonContent', () => {
  it('loads and validates JSON content', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ id: 'student', name: 'Student' }),
      }),
    )

    const content = await loadJsonContent(
      '/src/data/backgrounds.json',
      (value): value is { id: string; name: string } =>
        typeof value === 'object' &&
        value !== null &&
        'id' in value &&
        'name' in value,
    )

    expect(content).toEqual({ id: 'student', name: 'Student' })
  })

  it('rejects invalid HTTP responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      }),
    )

    await expect(
      loadJsonContent(
        '/missing.json',
        (value): value is unknown => value !== undefined,
      ),
    ).rejects.toThrow('Failed to load content')
  })
})
