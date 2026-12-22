import { afterEach, describe, expect, it, vi } from 'vitest'
import dialogueContent from '../data/dialogues.json'
import {
  getAvailableDialogueChoices,
  isDialogue,
  isDialogueContent,
  loadDialogues,
  selectDialogueChoice,
} from './dialogue'
import { createDefaultWorldState } from './world-state'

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

  it('filters choices against skills, traits, and flags', () => {
    const dialogue = dialogueContent[0]
    if (!dialogue || !isDialogue(dialogue)) {
      throw new Error('Expected valid dialogue fixture')
    }

    const state = createDefaultWorldState()
    expect(
      getAvailableDialogueChoices(dialogue, 'greeting', state).map(
        (choice) => choice.id,
      ),
    ).toEqual(['ask-orientation'])

    state.player.skills.debate = 1
    state.flags.orientation_complete = true
    expect(
      getAvailableDialogueChoices(dialogue, 'greeting', state).map(
        (choice) => choice.id,
      ),
    ).toEqual(['ask-hours', 'review-shift'])

    state.player.personality.empathic = 1
    expect(
      getAvailableDialogueChoices(dialogue, 'greeting', state).map(
        (choice) => choice.id,
      ),
    ).toEqual(['ask-hours', 'offer-help', 'review-shift'])
  })

  it('filters choices against relationship metrics', () => {
    const dialogue = dialogueContent.find(
      (entry) => entry.id === 'mara-relationship-arc',
    )
    if (!dialogue || !isDialogue(dialogue)) {
      throw new Error('Expected valid Mara relationship arc')
    }

    const state = createDefaultWorldState()
    expect(
      getAvailableDialogueChoices(dialogue, 'repair', state).map(
        (choice) => choice.id,
      ),
    ).toEqual(['avoid-accountability'])

    state.relationships.mara = { trust: 1, affection: 0, conflict: 1 }
    expect(
      getAvailableDialogueChoices(dialogue, 'repair', state).map(
        (choice) => choice.id,
      ),
    ).toEqual(['make-a-plan', 'avoid-accountability'])
  })

  it('holds relationship resolution until the required day', () => {
    const dialogue = dialogueContent.find(
      (entry) => entry.id === 'mara-relationship-arc',
    )
    if (!dialogue || !isDialogue(dialogue)) {
      throw new Error('Expected valid Mara relationship arc')
    }

    const state = createDefaultWorldState()
    state.flags.mara_setup_promise = true
    expect(
      getAvailableDialogueChoices(dialogue, 'promise', state).map(
        (choice) => choice.id,
      ),
    ).toEqual([])

    state.realWorldTime.day = 2
    expect(
      getAvailableDialogueChoices(dialogue, 'promise', state).map(
        (choice) => choice.id,
      ),
    ).toEqual(['keep-promise'])
  })

  it('starts both authored relationship arcs with saved consequences', () => {
    const maraArc = dialogueContent.find(
      (entry) => entry.id === 'mara-relationship-arc',
    )
    const professorArc = dialogueContent.find(
      (entry) => entry.id === 'professor-relationship-arc',
    )
    if (
      !maraArc ||
      !isDialogue(maraArc) ||
      !professorArc ||
      !isDialogue(professorArc)
    ) {
      throw new Error('Expected both relationship arc fixtures')
    }

    const maraResult = selectDialogueChoice(
      maraArc,
      'absence',
      'own-absence',
      createDefaultWorldState(),
    )
    expect(maraResult.nextNodeId).toBe('repair')
    expect(maraResult.state.relationships.mara).toEqual({
      trust: 1,
      affection: 0,
      conflict: 1,
    })

    const professorResult = selectDialogueChoice(
      professorArc,
      'discovery',
      'share-evidence',
      createDefaultWorldState(),
    )
    expect(professorResult.nextNodeId).toBe('review')
    expect(professorResult.state.relationships.professor).toEqual({
      trust: 1,
      affection: 1,
      conflict: 0,
    })
  })

  it('applies choice consequences and returns the next node', () => {
    const dialogue = dialogueContent[0]
    if (!dialogue || !isDialogue(dialogue)) {
      throw new Error('Expected valid dialogue fixture')
    }

    const state = createDefaultWorldState()
    state.player.skills.debate = 1
    const result = selectDialogueChoice(
      dialogue,
      'greeting',
      'ask-hours',
      state,
    )

    expect(result.nextNodeId).toBe('schedule')
    expect(result.state.flags.asked_mara_about_shift).toBe(true)
    expect(result.state.inventory['shift-note']).toBe(1)
    expect(result.state.player.skillExperience.debate).toBe(10)

    state.player.personality.empathic = 1
    const empathicResult = selectDialogueChoice(
      dialogue,
      'greeting',
      'offer-help',
      state,
    )
    expect(empathicResult.state.relationships.mara?.trust).toBe(1)
    expect(empathicResult.state.player.personality.empathic).toBe(2)
    expect(empathicResult.state.player.personalityFocus).toBe('empathic')
  })

  it('applies relationship consequences to selected dimensions', () => {
    const dialogue = {
      id: 'relationship-test',
      startNodeId: 'greeting',
      nodes: [
        {
          id: 'greeting',
          speaker: 'Mara',
          text: 'Thanks for checking in.',
          choices: [
            {
              id: 'offer-support',
              text: 'Offer support.',
              consequences: [
                {
                  type: 'change-relationship',
                  npcId: 'mara',
                  dimension: 'affection',
                  change: 2,
                },
                {
                  type: 'change-relationship',
                  npcId: 'mara',
                  dimension: 'conflict',
                  change: -1,
                },
              ],
            },
          ],
        },
      ],
    }
    expect(isDialogue(dialogue)).toBe(true)
    if (!isDialogue(dialogue))
      throw new Error('Expected valid dialogue fixture')

    const result = selectDialogueChoice(
      dialogue,
      'greeting',
      'offer-support',
      createDefaultWorldState(),
    )
    expect(result.state.relationships.mara).toEqual({
      trust: 0,
      affection: 2,
      conflict: 0,
    })
  })

  it('rejects dialogue consequences with unknown relationship dimensions', () => {
    const dialogue = {
      id: 'invalid-relationship-test',
      startNodeId: 'greeting',
      nodes: [
        {
          id: 'greeting',
          speaker: 'Mara',
          text: 'Hello.',
          choices: [
            {
              id: 'invalid',
              text: 'Change a stat.',
              consequences: [
                {
                  type: 'change-relationship',
                  npcId: 'mara',
                  dimension: 'loyalty',
                  change: 1,
                },
              ],
            },
          ],
        },
      ],
    }

    expect(isDialogue(dialogue)).toBe(false)
  })

  it('does not allow selecting a choice whose requirements are unmet', () => {
    const dialogue = dialogueContent[0]
    if (!dialogue || !isDialogue(dialogue)) {
      throw new Error('Expected valid dialogue fixture')
    }

    expect(() =>
      selectDialogueChoice(
        dialogue,
        'greeting',
        'offer-help',
        createDefaultWorldState(),
      ),
    ).toThrow('Dialogue choice is unavailable')
  })
})
