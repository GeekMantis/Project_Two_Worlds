import type { EnemyDefinition } from './enemy-content.ts'
import type { FantasyEncounter } from './fantasy-maps.ts'

export interface CombatStats {
  maxHp: number
  maxMp: number
  attack: number
  defense: number
  speed: number
}

export interface CombatAbility {
  id: string
  name: string
  kind: 'damage' | 'heal'
  target: 'enemy' | 'ally' | 'self'
  power: number
  manaCost: number
}

export interface Combatant {
  id: string
  name: string
  side: 'party' | 'enemy'
  stats: CombatStats
  hp: number
  mp: number
  abilities: CombatAbility[]
  guarding: boolean
}

export interface CombatState {
  party: Combatant[]
  enemies: Combatant[]
  turnOrder: string[]
  activeIndex: number
  round: number
  outcome: 'ongoing' | 'victory' | 'defeat'
}

export type CombatAction =
  | { type: 'attack'; targetId: string }
  | { type: 'guard' }
  | { type: 'ability'; abilityId: string; targetId: string }

function allCombatants(state: CombatState): Combatant[] {
  return [...state.party, ...state.enemies]
}

function isLiving(combatant: Combatant): boolean {
  return combatant.hp > 0
}

function findCombatant(state: CombatState, id: string): Combatant | undefined {
  return allCombatants(state).find((combatant) => combatant.id === id)
}

function withCombatant(state: CombatState, changed: Combatant): CombatState {
  const replace = (combatants: Combatant[]) =>
    combatants.map((combatant) =>
      combatant.id === changed.id ? changed : combatant,
    )
  return {
    ...state,
    party: replace(state.party),
    enemies: replace(state.enemies),
  }
}

function getOutcome(state: CombatState): CombatState['outcome'] {
  if (state.enemies.every((enemy) => !isLiving(enemy))) return 'victory'
  if (state.party.every((member) => !isLiving(member))) return 'defeat'
  return 'ongoing'
}

function updateOutcome(state: CombatState): CombatState {
  return { ...state, outcome: getOutcome(state) }
}

function makeTurnOrder(combatants: Combatant[]): string[] {
  return combatants
    .filter(isLiving)
    .map((combatant, index) => ({ combatant, index }))
    .sort(
      (a, b) =>
        b.combatant.stats.speed - a.combatant.stats.speed || a.index - b.index,
    )
    .map(({ combatant }) => combatant.id)
}

function validateCombatant(combatant: Combatant): boolean {
  return (
    combatant.id.trim().length > 0 &&
    combatant.name.trim().length > 0 &&
    (combatant.side === 'party' || combatant.side === 'enemy') &&
    Number.isSafeInteger(combatant.stats.maxHp) &&
    combatant.stats.maxHp > 0 &&
    Number.isSafeInteger(combatant.stats.maxMp) &&
    combatant.stats.maxMp >= 0 &&
    Number.isSafeInteger(combatant.stats.attack) &&
    combatant.stats.attack >= 0 &&
    Number.isSafeInteger(combatant.stats.defense) &&
    combatant.stats.defense >= 0 &&
    Number.isSafeInteger(combatant.stats.speed) &&
    combatant.stats.speed >= 0 &&
    Number.isSafeInteger(combatant.hp) &&
    combatant.hp > 0 &&
    combatant.hp <= combatant.stats.maxHp &&
    Number.isSafeInteger(combatant.mp) &&
    combatant.mp >= 0 &&
    combatant.mp <= combatant.stats.maxMp &&
    typeof combatant.guarding === 'boolean' &&
    Array.isArray(combatant.abilities) &&
    combatant.abilities.every(
      (ability) =>
        ability.id.trim().length > 0 &&
        ability.name.trim().length > 0 &&
        (ability.kind === 'damage' || ability.kind === 'heal') &&
        (ability.target === 'enemy' ||
          ability.target === 'ally' ||
          ability.target === 'self') &&
        Number.isSafeInteger(ability.power) &&
        ability.power > 0 &&
        Number.isSafeInteger(ability.manaCost) &&
        ability.manaCost >= 0 &&
        ((ability.kind === 'damage' && ability.target === 'enemy') ||
          (ability.kind === 'heal' && ability.target !== 'enemy')),
    )
  )
}

export function createCombatant(
  id: string,
  name: string,
  side: Combatant['side'],
  stats: CombatStats,
  abilities: CombatAbility[] = [],
): Combatant {
  const combatant: Combatant = {
    id,
    name,
    side,
    stats: { ...stats },
    hp: stats.maxHp,
    mp: stats.maxMp,
    abilities: abilities.map((ability) => ({ ...ability })),
    guarding: false,
  }
  if (!validateCombatant(combatant)) {
    throw new Error(`Invalid combatant: ${id}`)
  }
  return combatant
}

export function startCombat(
  party: Combatant[],
  enemies: Combatant[],
): CombatState {
  const combatants = [...party, ...enemies]
  const ids = combatants.map((combatant) => combatant.id)
  if (
    party.length === 0 ||
    enemies.length === 0 ||
    combatants.some((combatant) => !validateCombatant(combatant)) ||
    new Set(ids).size !== ids.length ||
    party.some((combatant) => combatant.side !== 'party') ||
    enemies.some((combatant) => combatant.side !== 'enemy')
  ) {
    throw new Error(
      'Combat requires valid, uniquely identified party and enemies',
    )
  }

  return {
    party: party.map((combatant) => ({ ...combatant })),
    enemies: enemies.map((combatant) => ({ ...combatant })),
    turnOrder: makeTurnOrder(combatants),
    activeIndex: 0,
    round: 1,
    outcome: 'ongoing',
  }
}

export function getActiveCombatant(state: CombatState): Combatant | undefined {
  return findCombatant(state, state.turnOrder[state.activeIndex])
}

function nextTurn(state: CombatState): CombatState {
  if (state.outcome !== 'ongoing') return state

  let nextIndex = state.activeIndex + 1
  while (
    nextIndex < state.turnOrder.length &&
    !isLiving(findCombatant(state, state.turnOrder[nextIndex])!)
  ) {
    nextIndex += 1
  }

  if (nextIndex < state.turnOrder.length) {
    return { ...state, activeIndex: nextIndex }
  }

  const turnOrder = makeTurnOrder(allCombatants(state))
  return {
    ...state,
    turnOrder,
    activeIndex: 0,
    round: state.round + 1,
  }
}

function resolveTarget(
  state: CombatState,
  actor: Combatant,
  targetId: string,
  targetType: CombatAbility['target'],
): Combatant {
  const target = findCombatant(state, targetId)
  if (!target || !isLiving(target)) {
    throw new Error(`Invalid combat target: ${targetId}`)
  }
  if (
    (targetType === 'enemy' && target.side === actor.side) ||
    (targetType === 'ally' && target.side !== actor.side) ||
    (targetType === 'self' && target.id !== actor.id)
  ) {
    throw new Error(`Target ${targetId} is not valid for ${targetType}`)
  }
  return target
}

function applyDamage(
  state: CombatState,
  target: Combatant,
  damage: number,
): CombatState {
  const appliedDamage = target.guarding
    ? Math.max(1, Math.floor(damage / 2))
    : damage
  return withCombatant(state, {
    ...target,
    hp: Math.max(0, target.hp - appliedDamage),
    guarding: false,
  })
}

function useAbility(
  state: CombatState,
  actor: Combatant,
  ability: CombatAbility,
  target: Combatant,
): CombatState {
  if (actor.mp < ability.manaCost) {
    throw new Error(`Not enough mana for ${ability.name}`)
  }

  let changed = withCombatant(state, {
    ...actor,
    mp: actor.mp - ability.manaCost,
  })
  if (ability.kind === 'damage') {
    const currentTarget = findCombatant(changed, target.id)!
    const damage = Math.max(
      1,
      actor.stats.attack + ability.power - currentTarget.stats.defense,
    )
    changed = applyDamage(changed, currentTarget, damage)
  } else {
    const currentTarget = findCombatant(changed, target.id)!
    changed = withCombatant(changed, {
      ...currentTarget,
      hp: Math.min(currentTarget.stats.maxHp, currentTarget.hp + ability.power),
    })
  }
  return changed
}

function resolveAction(state: CombatState, action: CombatAction): CombatState {
  if (state.outcome !== 'ongoing') {
    throw new Error('Combat has already ended')
  }
  const actor = getActiveCombatant(state)
  if (!actor || !isLiving(actor)) {
    throw new Error('Combat has no active combatant')
  }

  let changed: CombatState
  if (action.type === 'guard') {
    changed = withCombatant(state, { ...actor, guarding: true })
  } else if (action.type === 'attack') {
    const target = resolveTarget(state, actor, action.targetId, 'enemy')
    const damage = Math.max(1, actor.stats.attack - target.stats.defense)
    changed = applyDamage(state, target, damage)
  } else {
    const ability = actor.abilities.find(
      (candidate) => candidate.id === action.abilityId,
    )
    if (!ability) throw new Error(`Unknown ability: ${action.abilityId}`)
    const target = resolveTarget(state, actor, action.targetId, ability.target)
    if (
      (ability.kind === 'damage' && ability.target !== 'enemy') ||
      (ability.kind === 'heal' && ability.target === 'enemy')
    ) {
      throw new Error(`Invalid target type for ${ability.kind} ability`)
    }
    changed = useAbility(state, actor, ability, target)
  }

  changed = updateOutcome(changed)
  return changed.outcome === 'ongoing' ? nextTurn(changed) : changed
}

export function resolveCombatTurn(
  state: CombatState,
  action: CombatAction,
): CombatState {
  return resolveAction(state, action)
}

function chooseEnemyAction(state: CombatState, actor: Combatant): CombatAction {
  const healingAbility = actor.abilities
    .filter(
      (ability) =>
        ability.kind === 'heal' &&
        ability.target !== 'enemy' &&
        actor.mp >= ability.manaCost,
    )
    .sort((a, b) => b.power - a.power)[0]
  const allies = state.enemies.filter(isLiving)
  const injuredAlly = allies
    .filter((ally) => ally.hp < ally.stats.maxHp)
    .sort((a, b) => a.hp / a.stats.maxHp - b.hp / b.stats.maxHp)[0]

  if (healingAbility && injuredAlly && actor.hp <= actor.stats.maxHp / 2) {
    return {
      type: 'ability',
      abilityId: healingAbility.id,
      targetId: healingAbility.target === 'self' ? actor.id : injuredAlly.id,
    }
  }

  const damageAbility = actor.abilities
    .filter(
      (ability) =>
        ability.kind === 'damage' &&
        ability.target === 'enemy' &&
        actor.mp >= ability.manaCost,
    )
    .sort((a, b) => b.power - a.power)[0]
  const target = state.party.filter(isLiving).sort((a, b) => a.hp - b.hp)[0]
  if (!target) throw new Error('Enemy has no living target')
  return damageAbility
    ? { type: 'ability', abilityId: damageAbility.id, targetId: target.id }
    : { type: 'attack', targetId: target.id }
}

export function resolveEnemyTurn(state: CombatState): CombatState {
  const actor = getActiveCombatant(state)
  if (!actor || actor.side !== 'enemy') {
    throw new Error('It is not an enemy turn')
  }
  return resolveAction(state, chooseEnemyAction(state, actor))
}

export function startEncounter(
  party: Combatant[],
  encounter: FantasyEncounter,
  enemyDefinitions: EnemyDefinition[],
): CombatState {
  const enemies = encounter.enemies.flatMap(({ enemyId, count }) => {
    const definition = enemyDefinitions.find((enemy) => enemy.id === enemyId)
    if (!definition) throw new Error(`Unknown enemy definition: ${enemyId}`)
    return Array.from({ length: count }, (_, index) =>
      createCombatant(
        `${enemyId}-${index + 1}`,
        definition.name,
        'enemy',
        definition.stats,
        definition.abilities,
      ),
    )
  })
  return startCombat(party, enemies)
}
