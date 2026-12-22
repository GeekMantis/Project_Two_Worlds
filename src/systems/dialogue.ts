import type { Dialogue, DialogueNode } from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'

const DEFAULT_DIALOGUE_URL = new URL('../data/dialogues.json', import.meta.url)
  .href

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isDialogueNode(value: unknown): value is DialogueNode {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.speaker) ||
    !isNonEmptyString(value.text) ||
    !Array.isArray(value.choices)
  ) {
    return false
  }

  const choiceIds = new Set<string>()
  return value.choices.every((choice: unknown) => {
    if (
      !isRecord(choice) ||
      !isNonEmptyString(choice.id) ||
      !isNonEmptyString(choice.text) ||
      (choice.nextNodeId !== undefined &&
        !isNonEmptyString(choice.nextNodeId)) ||
      choiceIds.has(choice.id)
    ) {
      return false
    }

    choiceIds.add(choice.id)
    return true
  })
}

export function isDialogue(value: unknown): value is Dialogue {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.startNodeId) ||
    !Array.isArray(value.nodes) ||
    value.nodes.length === 0 ||
    !value.nodes.every(isDialogueNode)
  ) {
    return false
  }

  const nodes = value.nodes
  const nodeIds = new Set(nodes.map((node) => node.id))
  if (nodeIds.size !== nodes.length || !nodeIds.has(value.startNodeId)) {
    return false
  }

  return nodes.every((node) =>
    node.choices.every(
      (choice) =>
        choice.nextNodeId === undefined || nodeIds.has(choice.nextNodeId),
    ),
  )
}

export function isDialogueContent(value: unknown): value is Dialogue[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isDialogue)) {
    return false
  }

  const dialogueIds = new Set(value.map((dialogue) => dialogue.id))
  return dialogueIds.size === value.length
}

export function loadDialogues(url = DEFAULT_DIALOGUE_URL): Promise<Dialogue[]> {
  return loadJsonContent(url, isDialogueContent)
}
