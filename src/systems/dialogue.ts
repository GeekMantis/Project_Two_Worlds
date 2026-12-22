import type {
  Dialogue,
  DialogueChoice,
  DialogueConsequence,
  DialogueNode,
  DialogueRequirement,
} from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import { applyPersonalityDecision, isPersonalityTrait } from './personality.ts'
import {
  changeRelationship,
  getRelationshipState,
  isRelationshipDimension,
} from './relationships.ts'
import { addSkillExperience } from './stats.ts'
import {
  changeWorldStateInventory,
  setWorldStateFlag,
  type WorldState,
} from './world-state.ts'

const DEFAULT_DIALOGUE_URL = new URL('../data/dialogues.json', import.meta.url)
  .href

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isNonnegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

function isDialogueRequirement(value: unknown): value is DialogueRequirement {
  if (!isRecord(value)) return false

  switch (value.type) {
    case 'flag':
      return isNonEmptyString(value.flagId) && typeof value.value === 'boolean'
    case 'skill':
      return (
        isNonEmptyString(value.skillId) &&
        isNonnegativeSafeInteger(value.minimumLevel)
      )
    case 'trait':
      return (
        isPersonalityTrait(value.trait) &&
        isNonnegativeSafeInteger(value.minimumPoints)
      )
    case 'relationship':
      return (
        isNonEmptyString(value.npcId) &&
        isRelationshipDimension(value.dimension) &&
        isNonnegativeSafeInteger(value.minimumValue)
      )
    case 'day':
      return isNonnegativeSafeInteger(value.minimumDay) && value.minimumDay > 0
    default:
      return false
  }
}

function isDialogueConsequence(value: unknown): value is DialogueConsequence {
  if (!isRecord(value)) return false

  switch (value.type) {
    case 'set-flag':
      return isNonEmptyString(value.flagId) && typeof value.value === 'boolean'
    case 'change-inventory':
      return isNonEmptyString(value.itemId) && isSafeInteger(value.change)
    case 'change-relationship':
      return (
        isNonEmptyString(value.npcId) &&
        isSafeInteger(value.change) &&
        (value.dimension === undefined ||
          isRelationshipDimension(value.dimension))
      )
    case 'personality-decision':
      return isPersonalityTrait(value.trait)
    case 'skill-experience':
      return (
        isNonEmptyString(value.skillId) &&
        isNonnegativeSafeInteger(value.amount) &&
        value.amount > 0
      )
    default:
      return false
  }
}

function isDialogueChoice(value: unknown): value is DialogueChoice {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.text) &&
    (value.nextNodeId === undefined || isNonEmptyString(value.nextNodeId)) &&
    (value.requirements === undefined ||
      (Array.isArray(value.requirements) &&
        value.requirements.every(isDialogueRequirement))) &&
    (value.consequences === undefined ||
      (Array.isArray(value.consequences) &&
        value.consequences.every(isDialogueConsequence)))
  )
}

function isDialogueChoiceList(value: unknown): value is DialogueChoice[] {
  if (!Array.isArray(value)) return false

  const choiceIds = new Set<string>()
  return value.every((choice: unknown) => {
    if (!isDialogueChoice(choice) || choiceIds.has(choice.id)) return false
    choiceIds.add(choice.id)
    return true
  })
}

function isDialogueNode(value: unknown): value is DialogueNode {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.speaker) ||
    !isNonEmptyString(value.text) ||
    !isDialogueChoiceList(value.choices)
  ) {
    return false
  }

  return true
}

function isDialogueNodeList(value: unknown): value is DialogueNode[] {
  return Array.isArray(value) && value.length > 0 && value.every(isDialogueNode)
}

export function isDialogue(value: unknown): value is Dialogue {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.startNodeId) ||
    !isDialogueNodeList(value.nodes)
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

function isDialogueList(value: unknown): value is Dialogue[] {
  return Array.isArray(value) && value.every(isDialogue)
}

export function isDialogueContent(value: unknown): value is Dialogue[] {
  if (!isDialogueList(value) || value.length === 0) {
    return false
  }

  const dialogueIds = new Set(value.map((dialogue) => dialogue.id))
  return dialogueIds.size === value.length
}

export function loadDialogues(url = DEFAULT_DIALOGUE_URL): Promise<Dialogue[]> {
  return loadJsonContent(url, isDialogueContent)
}

export interface DialogueChoiceResult {
  state: WorldState
  nextNodeId: string | null
}

function findDialogueNode(dialogue: Dialogue, nodeId: string): DialogueNode {
  const node = dialogue.nodes.find((candidate) => candidate.id === nodeId)
  if (!node) throw new Error(`Unknown dialogue node: ${nodeId}`)
  return node
}

function meetsRequirement(
  requirement: DialogueRequirement,
  state: WorldState,
): boolean {
  switch (requirement.type) {
    case 'flag':
      return (state.flags[requirement.flagId] ?? false) === requirement.value
    case 'skill':
      return (
        (state.player.skills[requirement.skillId] ?? 0) >=
        requirement.minimumLevel
      )
    case 'trait':
      return (
        state.player.personality[requirement.trait] >= requirement.minimumPoints
      )
    case 'relationship':
      return (
        getRelationshipState(state, requirement.npcId)[requirement.dimension] >=
        requirement.minimumValue
      )
    case 'day':
      return state.realWorldTime.day >= requirement.minimumDay
  }
}

function isChoiceAvailable(choice: DialogueChoice, state: WorldState): boolean {
  return (choice.requirements ?? []).every((requirement) =>
    meetsRequirement(requirement, state),
  )
}

export function getAvailableDialogueChoices(
  dialogue: Dialogue,
  nodeId: string,
  state: WorldState,
): DialogueChoice[] {
  return findDialogueNode(dialogue, nodeId).choices.filter((choice) =>
    isChoiceAvailable(choice, state),
  )
}

function applyDialogueConsequence(
  state: WorldState,
  consequence: DialogueConsequence,
): WorldState {
  switch (consequence.type) {
    case 'set-flag':
      return setWorldStateFlag(state, consequence.flagId, consequence.value)
    case 'change-inventory':
      return changeWorldStateInventory(
        state,
        consequence.itemId,
        consequence.change,
      )
    case 'change-relationship':
      return changeRelationship(
        state,
        consequence.npcId,
        consequence.change,
        consequence.dimension,
      )
    case 'personality-decision':
      return applyPersonalityDecision(state, consequence.trait)
    case 'skill-experience':
      return addSkillExperience(state, consequence.skillId, consequence.amount)
  }
}

export function selectDialogueChoice(
  dialogue: Dialogue,
  nodeId: string,
  choiceId: string,
  state: WorldState,
): DialogueChoiceResult {
  const node = findDialogueNode(dialogue, nodeId)
  const choice = node.choices.find((candidate) => candidate.id === choiceId)
  if (!choice) throw new Error(`Unknown dialogue choice: ${choiceId}`)
  if (!isChoiceAvailable(choice, state)) {
    throw new Error(`Dialogue choice is unavailable: ${choiceId}`)
  }

  let nextState = state
  for (const consequence of choice.consequences ?? []) {
    nextState = applyDialogueConsequence(nextState, consequence)
  }

  return {
    state: nextState,
    nextNodeId: choice.nextNodeId ?? null,
  }
}
