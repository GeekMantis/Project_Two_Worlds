import { describe, expect, it } from 'vitest'
import enemyContent from '../data/enemies.json'
import mapContent from '../data/fantasy-maps.json'
import type { CombatAbility, CombatStats, Combatant } from './combat'
import {
  createCombatant,
  getActiveCombatant,
  resolveCombatTurn,
  resolveEnemyTurn,
  startCombat,
  startEncounter,
} from './combat'
import { getEnemyDefinitions, isEnemyContent } from './enemy-content'
import { isFantasyMapContent } from './fantasy-maps'

const playerStats: CombatStats = {
  maxHp: 40,
  maxMp: 8,
  attack: 10,
  defense: 3,
  speed: 8,
}

const healingAbility: CombatAbility = {
  id: 'field-tonic',
  name: 'Field Tonic',
  kind: 'heal',
  target: 'ally',
  power: 8,
  manaCost: 2,
}

function createPartyMember(): Combatant {
  return createCombatant('hero', 'Hero', 'party', playerStats, [healingAbility])
}

describe('combat turn engine', () => {
  it('orders turns by speed and resolves attacks into victory', () => {
    const enemy = createCombatant('raider', 'Raider', 'enemy', {
      maxHp: 6,
      maxMp: 0,
      attack: 2,
      defense: 1,
      speed: 3,
    })
    const combat = startCombat([createPartyMember()], [enemy])
    expect(getActiveCombatant(combat)?.id).toBe('hero')

    const result = resolveCombatTurn(combat, {
      type: 'attack',
      targetId: 'raider',
    })
    expect(result.outcome).toBe('victory')
    expect(result.enemies[0].hp).toBe(0)
    expect(combat.enemies[0].hp).toBe(6)
  })

  it('supports guarding and enemy AI actions', () => {
    const enemy = createCombatant(
      'sentinel',
      'Sentinel',
      'enemy',
      {
        maxHp: 34,
        maxMp: 3,
        attack: 6,
        defense: 4,
        speed: 6,
      },
      [
        {
          id: 'pulse',
          name: 'Pulse',
          kind: 'damage',
          target: 'enemy',
          power: 5,
          manaCost: 2,
        },
      ],
    )
    const party = createPartyMember()
    let combat = startCombat([party], [enemy])
    combat = resolveCombatTurn(combat, { type: 'guard' })
    combat = resolveEnemyTurn(combat)

    expect(combat.party[0].hp).toBe(36)
    expect(combat.enemies[0].mp).toBe(1)
  })

  it('spends mana on abilities and caps healing at maximum health', () => {
    const healer = createPartyMember()
    const ally = createCombatant('ally', 'Ally', 'party', {
      ...playerStats,
      maxHp: 12,
      speed: 2,
    })
    const enemy = createCombatant('enemy', 'Enemy', 'enemy', {
      maxHp: 20,
      maxMp: 0,
      attack: 2,
      defense: 0,
      speed: 1,
    })
    let combat = startCombat([healer, ally], [enemy])
    combat = {
      ...combat,
      activeIndex: combat.turnOrder.indexOf('hero'),
      party: combat.party.map((member) =>
        member.id === 'ally' ? { ...member, hp: 5 } : member,
      ),
    }
    combat = resolveCombatTurn(combat, {
      type: 'ability',
      abilityId: 'field-tonic',
      targetId: 'ally',
    })
    expect(combat.party.find((member) => member.id === 'ally')?.hp).toBe(12)
    expect(combat.party[0].mp).toBe(6)
  })

  it('rejects invalid targets, unavailable turns, and bad encounters', () => {
    const enemy = createCombatant('enemy', 'Enemy', 'enemy', {
      maxHp: 20,
      maxMp: 0,
      attack: 2,
      defense: 0,
      speed: 1,
    })
    const combat = startCombat([createPartyMember()], [enemy])
    expect(() =>
      resolveCombatTurn(combat, { type: 'attack', targetId: 'hero' }),
    ).toThrow('not valid for enemy')

    expect(isEnemyContent(enemyContent)).toBe(true)
    expect(isFantasyMapContent(mapContent)).toBe(true)
    const dungeon = mapContent.find((map) => map.id === 'ashen-archive-dungeon')
    if (!dungeon) throw new Error('Expected dungeon fixture')
    const bossEncounter = dungeon.encounters.find(
      (encounter) => encounter.id === 'archive-warden-boss',
    )
    if (!bossEncounter) throw new Error('Expected boss encounter')
    expect(
      startEncounter(
        [createPartyMember()],
        bossEncounter,
        getEnemyDefinitions(),
      ).enemies[0].id,
    ).toBe('echo-warden-1')
    expect(() =>
      startEncounter(
        [createPartyMember()],
        { ...bossEncounter, enemies: [{ enemyId: 'missing', count: 1 }] },
        getEnemyDefinitions(),
      ),
    ).toThrow('Unknown enemy definition')
  })
})
