export interface Position {
  x: number
  y: number
}

export function isInteractionInRange(
  source: Position,
  target: Position,
  range: number,
): boolean {
  const dx = source.x - target.x
  const dy = source.y - target.y
  return Math.hypot(dx, dy) <= range
}
