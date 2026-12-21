import type { CharacterBackground } from '../types/content.ts'

export function findBackground(
  backgrounds: CharacterBackground[],
  id: string,
): CharacterBackground | undefined {
  return backgrounds.find((background) => background.id === id)
}

export function getNextBackgroundIndex(
  currentIndex: number,
  direction: number,
  total: number,
): number {
  if (total <= 0) return 0
  return (currentIndex + direction + total) % total
}

export const STARTING_TRAITS = [
  { id: 'direct', name: 'Direct' },
  { id: 'diplomatic', name: 'Diplomatic' },
  { id: 'analytical', name: 'Analytical' },
] as const
