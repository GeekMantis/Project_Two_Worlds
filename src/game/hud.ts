import backgroundsJson from '../data/backgrounds.json'
import type { WorldState } from '../systems/world-state.ts'
import type { CharacterBackground } from '../types/content.ts'

const backgrounds = backgroundsJson as CharacterBackground[]

export function formatHudText(state: WorldState): string {
  const worldName =
    state.currentWorld === 'real-world' ? 'REAL WORLD' : 'ASTERRA'
  const period = state.realWorldTime.period.toUpperCase()
  const character = state.character
  const background = character
    ? (backgrounds.find(({ id }) => id === character.backgroundId)?.name ??
      character.backgroundId)
    : 'NO CHARACTER'
  const focus =
    state.player.personalityFocus ?? character?.startingTrait ?? 'NO FOCUS'
  const skillEntries = Object.entries(state.player.skills).sort(
    ([left], [right]) => left.localeCompare(right),
  )
  const skillLines: string[] = []

  for (let index = 0; index < skillEntries.length; index += 3) {
    const prefix = index === 0 ? 'SKILLS ' : '       '
    const skills = skillEntries
      .slice(index, index + 3)
      .map(
        ([skillId, level]) => `${skillId.slice(0, 3).toUpperCase()} ${level}`,
      )
      .join('  ')
    skillLines.push(`${prefix}${skills}`)
  }

  if (skillLines.length === 0) {
    skillLines.push('SKILLS —')
  }

  return [
    `${worldName} · DAY ${state.realWorldTime.day} · ${period}`,
    `${background.toUpperCase()} · ${focus.toUpperCase()}`,
    ...skillLines,
  ].join('\n')
}
