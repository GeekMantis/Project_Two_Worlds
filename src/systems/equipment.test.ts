import { describe, expect, it } from 'vitest'
import equipmentContent from '../data/equipment.json'
import type { CombatStats } from './combat'
import { createCombatant, resolveCombatTurn, startCombat } from './combat'
import {
  addEquipment,
  createEquipmentInventory,
  createEquippedCombatant,
  equipItem,
  getCombatStatsWithEquipment,
  getEquipmentDefinitions,
  getEquipmentItems,
  getWorldStateEquipment,
  isEquipmentContent,
  removeEquipment,
  setWorldStateEquipment,
  unequipItem,
} from './equipment'
import { deserializeWorldState, serializeWorldState } from './save-state'
import { createDefaultWorldState } from './world-state'

const baseStats: CombatStats = {
  maxHp: 40,
  maxMp: 8,
  attack: 10,
  defense: 3,
  speed: 4,
}
const definitions = getEquipmentDefinitions()

describe('equipment inventory', () => {
  it('validates JSON equipment, equips items, and applies bounded stat bonuses', () => {
    expect(isEquipmentContent(equipmentContent)).toBe(true)
    const inventory = addEquipment(
      createEquipmentInventory(),
      definitions,
      'ironbound-sword',
      1,
    )
    const equipped = equipItem(inventory, definitions, 'ironbound-sword')

    expect(getEquipmentItems(equipped, definitions)).toEqual([])
    expect(
      getCombatStatsWithEquipment(baseStats, equipped, definitions),
    ).toEqual({ ...baseStats, attack: 13 })
    expect(inventory.equipped.weapon).toBeNull()

    const combatant = createEquippedCombatant(
      'hero',
      'Hero',
      'party',
      baseStats,
      [],
      equipped,
      definitions,
    )
    const enemy = createCombatant('enemy', 'Enemy', 'enemy', {
      maxHp: 20,
      maxMp: 0,
      attack: 1,
      defense: 0,
      speed: 1,
    })
    const combat = resolveCombatTurn(startCombat([combatant], [enemy]), {
      type: 'attack',
      targetId: 'enemy',
    })
    expect(combat.enemies[0].hp).toBe(7)
  })

  it('keeps equipped copies out of removable stock and supports unequipping', () => {
    let inventory = addEquipment(
      createEquipmentInventory(),
      definitions,
      'ashguard-vest',
      2,
    )
    inventory = equipItem(inventory, definitions, 'ashguard-vest')
    expect(getEquipmentItems(inventory, definitions)[0].quantity).toBe(1)
    expect(() =>
      removeEquipment(inventory, definitions, 'ashguard-vest', 2),
    ).toThrow('Insufficient unequipped equipment')

    inventory = unequipItem(inventory, 'armor', definitions)
    inventory = removeEquipment(inventory, definitions, 'ashguard-vest', 2)
    expect(getEquipmentItems(inventory, definitions)).toEqual([])
  })

  it('persists equipped inventory in WorldState and rejects invalid saved gear', () => {
    const inventory = equipItem(
      addEquipment(
        createEquipmentInventory(),
        definitions,
        'ironbound-sword',
        1,
      ),
      definitions,
      'ironbound-sword',
    )
    const state = setWorldStateEquipment(
      createDefaultWorldState(),
      inventory,
      definitions,
    )
    const loaded = deserializeWorldState(serializeWorldState(state))

    expect(getWorldStateEquipment(loaded)).toEqual(inventory)
    expect(() =>
      deserializeWorldState(
        JSON.stringify({
          ...state,
          equipment: {
            ...inventory,
            equipped: { ...inventory.equipped, weapon: 'missing-item' },
          },
        }),
      ),
    ).toThrow('Invalid saved WorldState')
  })

  it('rejects unknown equipment and invalid stat fields', () => {
    expect(
      isEquipmentContent([
        {
          ...equipmentContent[0],
          bonuses: { criticalChance: 100 },
        },
      ]),
    ).toBe(false)
    expect(() =>
      addEquipment(createEquipmentInventory(), definitions, 'missing-item', 1),
    ).toThrow('Unknown equipment item')
  })
})
