import { afterEach, describe, expect, it, vi } from 'vitest'
import itemContent from '../data/items.json'
import recipeContent from '../data/recipes.json'
import {
  craftRecipe,
  isCraftingRecipeContent,
  loadCraftingRecipes,
} from './crafting'
import { addItem, isItemContent } from './inventory'
import { createDefaultWorldState } from './world-state'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function getItems() {
  if (!isItemContent(itemContent)) {
    throw new Error('Expected valid item fixture')
  }
  return itemContent
}

function getRecipes() {
  if (!isCraftingRecipeContent(recipeContent)) {
    throw new Error('Expected valid recipe fixture')
  }
  return recipeContent
}

function getRecipe() {
  const recipes = getRecipes()
  const recipe = recipes[0]
  if (!recipe) throw new Error('Expected a crafting recipe fixture')
  return recipe
}

describe('crafting recipe content', () => {
  it('validates and loads recipe definitions from JSON', async () => {
    expect(isCraftingRecipeContent(recipeContent)).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => recipeContent,
      }),
    )
    await expect(loadCraftingRecipes('/recipes.json')).resolves.toEqual(
      recipeContent,
    )
  })

  it('rejects duplicate recipe and ingredient ids', () => {
    const recipe = getRecipe()
    expect(isCraftingRecipeContent([recipe, { ...recipe }])).toBe(false)
    const firstIngredient = recipe.ingredients[0]
    if (!firstIngredient) throw new Error('Expected an ingredient fixture')
    expect(
      isCraftingRecipeContent([
        {
          ...recipe,
          ingredients: [firstIngredient, firstIngredient],
        },
      ]),
    ).toBe(false)
  })
})

describe('crafting', () => {
  it('consumes ingredients and creates the output while preserving the tool', () => {
    const items = getItems()
    const recipe = getRecipe()
    let state = createDefaultWorldState()
    state.player.skills.repair = 1
    state = addItem(state, items, 'scrap-electronics', 2)
    state = addItem(state, items, 'copper-wire', 1)
    state = addItem(state, items, 'repair-kit', 1)

    const crafted = craftRecipe(state, getRecipes(), items, recipe.id)

    expect(crafted.inventory['scrap-electronics']).toBe(0)
    expect(crafted.inventory['copper-wire']).toBe(0)
    expect(crafted.inventory['repair-kit']).toBe(1)
    expect(crafted.inventory['diagnostic-tool']).toBe(1)
    expect(state.inventory['scrap-electronics']).toBe(2)
  })

  it('does not mutate inventory when materials, tools, or skill are missing', () => {
    const items = getItems()
    const recipes = [getRecipe()]
    let state = createDefaultWorldState()
    state.player.skills.repair = 1
    state = addItem(state, items, 'scrap-electronics', 2)

    expect(() => craftRecipe(state, recipes, items, recipes[0]!.id)).toThrow(
      'Required tool missing',
    )
    expect(state.inventory['scrap-electronics']).toBe(2)

    const equipped = addItem(state, items, 'repair-kit', 1)
    expect(() => craftRecipe(equipped, recipes, items, recipes[0]!.id)).toThrow(
      'Insufficient inventory for copper-wire',
    )
    expect(equipped.inventory['scrap-electronics']).toBe(2)

    const unskilled = {
      ...equipped,
      player: { ...equipped.player, skills: {} },
    }
    expect(() =>
      craftRecipe(unskilled, recipes, items, recipes[0]!.id),
    ).toThrow('Insufficient skill for recipe')
  })

  it('rejects unknown recipes and invalid item references', () => {
    const recipe = getRecipe()
    expect(() =>
      craftRecipe(createDefaultWorldState(), [recipe], getItems(), 'unknown'),
    ).toThrow('Unknown crafting recipe')
    expect(() =>
      craftRecipe(
        createDefaultWorldState(),
        [{ ...recipe, output: { itemId: 'missing-item', quantity: 1 } }],
        getItems(),
        recipe.id,
      ),
    ).toThrow('Unknown inventory item')
  })
})
