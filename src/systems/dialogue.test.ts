import { afterEach, describe, expect, it, vi } from 'vitest'
import dialogueContent from '../data/dialogues.json'
import { isDialogue, isDialogueContent, loadDialogues } from './dialogue'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('dialogue content', () => {
  it('validates dialogue JSON with a reachable start node and choices', () => {
    expect(isDialogueContent(dialogueContent)).toBe(true)
  })

  it('rejects invalid node references and duplicate node or choice IDs', () => {
    const invalidDialogue = {
      id: 'invalid',
      startNodeId: 'missing',
      nodes: [
        {
          id: 'start',
          speaker: 'Mara',
          text: 'Hello.',
          choices: [{ id: 'reply', text: 'Hi.', nextNodeId: 'missing' }],
        },
      ],
    }

    expect(isDialogue(invalidDialogue)).toBe(false)
    const dialogue = dialogueContent[0]
    const firstNode = dialogue?.nodes[0]
    expect(
      isDialogue({
        ...dialogue,
        nodes: [firstNode, firstNode],
      }),
    ).toBe(false)
    expect(
      isDialogue({
        ...dialogue,
        nodes: [
          {
            ...firstNode,
            choices: [
              { id: 'duplicate', text: 'First choice' },
              { id: 'duplicate', text: 'Second choice' },
            ],
          },
        ],
      }),
    ).toBe(false)
    expect(
      isDialogueContent([dialogue, { ...dialogue, id: dialogue?.id }]),
    ).toBe(false)
  })

  it('loads and validates dialogue JSON through the shared content loader', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => dialogueContent,
      }),
    )

    await expect(loadDialogues('/dialogues.json')).resolves.toEqual(
      dialogueContent,
    )
  })

  it('rejects malformed dialogue JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => [{ id: 'invalid', nodes: [] }],
      }),
    )

    await expect(loadDialogues('/dialogues.json')).rejects.toThrow(
      'Invalid content',
    )
  })
})
