import type {
  CraftingIngredient,
  CraftingRecipe,
  ItemDefinition,
} from '../types/content.ts'
import { loadJsonContent } from './content-loader.ts'
import { addItem, hasItem, removeItem } from './inventory.ts'
import { MAX_SKILL_LEVEL } from './stats.ts'
import type { WorldState } from './world-state.ts'

const DEFAULT_RECIPES_URL = new URL('../data/recipes.json', import.meta.url)
  .href

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isCraftingIngredient(value: unknown): value is CraftingIngredient {
  return (
    isRecord(value) &&
    isNonEmptyString(value.itemId) &&
    isPositiveSafeInteger(value.quantity)
  )
}

function isSkillRequirement(
  value: unknown,
): value is NonNullable<CraftingRecipe['skillRequirement']> {
  return (
    isRecord(value) &&
    isNonEmptyString(value.skillId) &&
    typeof value.minimumLevel === 'number' &&
    Number.isSafeInteger(value.minimumLevel) &&
    value.minimumLevel >= 0 &&
    value.minimumLevel <= MAX_SKILL_LEVEL
  )
}

function isCraftingRecipe(value: unknown): value is CraftingRecipe {
  if (
    !isRecord(value) ||
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.name) ||
    !isNonEmptyString(value.description) ||
    !Array.isArray(value.ingredients) ||
    value.ingredients.length === 0 ||
    !value.ingredients.every(isCraftingIngredient) ||
    !isCraftingIngredient(value.output) ||
    (value.toolItemId !== undefined && !isNonEmptyString(value.toolItemId)) ||
    (value.skillRequirement !== undefined &&
      !isSkillRequirement(value.skillRequirement))
  ) {
    return false
  }

  const ingredientIds = new Set<string>()
  return value.ingredients.every((ingredient: CraftingIngredient) => {
    if (ingredientIds.has(ingredient.itemId)) return false
    ingredientIds.add(ingredient.itemId)
    return true
  })
}

export function isCraftingRecipeContent(
  value: unknown,
): value is CraftingRecipe[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isCraftingRecipe)
  ) {
    return false
  }

  const recipeIds = new Set<string>()
  return value.every((recipe: CraftingRecipe) => {
    if (recipeIds.has(recipe.id)) return false
    recipeIds.add(recipe.id)
    return true
  })
}

export function loadCraftingRecipes(
  url = DEFAULT_RECIPES_URL,
): Promise<CraftingRecipe[]> {
  return loadJsonContent(url, isCraftingRecipeContent)
}

function requireItem(items: ItemDefinition[], itemId: string): ItemDefinition {
  const item = items.find((candidate) => candidate.id === itemId)
  if (!item) throw new Error(`Unknown inventory item: ${itemId}`)
  return item
}

function validateRecipeItems(
  recipe: CraftingRecipe,
  items: ItemDefinition[],
): void {
  for (const ingredient of recipe.ingredients) {
    requireItem(items, ingredient.itemId)
  }
  requireItem(items, recipe.output.itemId)

  if (recipe.toolItemId) {
    const tool = requireItem(items, recipe.toolItemId)
    if (tool.category !== 'tool') {
      throw new Error(
        `Crafting requirement is not a tool: ${recipe.toolItemId}`,
      )
    }
  }
}

export function craftRecipe(
  state: WorldState,
  recipes: CraftingRecipe[],
  items: ItemDefinition[],
  recipeId: string,
): WorldState {
  const recipe = recipes.find((candidate) => candidate.id === recipeId)
  if (!recipe) throw new Error(`Unknown crafting recipe: ${recipeId}`)
  validateRecipeItems(recipe, items)

  if (recipe.toolItemId && !hasItem(state, items, recipe.toolItemId)) {
    throw new Error(`Required tool missing for recipe: ${recipe.id}`)
  }

  if (recipe.skillRequirement) {
    const { skillId, minimumLevel } = recipe.skillRequirement
    const skillLevel = state.player.skills[skillId] ?? 0
    if (
      !Number.isInteger(skillLevel) ||
      skillLevel < 0 ||
      skillLevel > MAX_SKILL_LEVEL
    ) {
      throw new Error(`Invalid skill level for ${skillId}`)
    }
    if (skillLevel < minimumLevel) {
      throw new Error(
        `Insufficient skill for recipe ${recipe.id}: ${minimumLevel} required, ${skillLevel} available`,
      )
    }
  }

  for (const ingredient of recipe.ingredients) {
    if (!hasItem(state, items, ingredient.itemId, ingredient.quantity)) {
      throw new Error(
        `Insufficient inventory for ${ingredient.itemId}: ${ingredient.quantity} required`,
      )
    }
  }

  let nextState = state
  for (const ingredient of recipe.ingredients) {
    nextState = removeItem(
      nextState,
      items,
      ingredient.itemId,
      ingredient.quantity,
    )
  }
  return addItem(nextState, items, recipe.output.itemId, recipe.output.quantity)
}
