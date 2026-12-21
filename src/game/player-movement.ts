export interface MovementInput {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
}

export interface MovementVelocity {
  x: number
  y: number
}

export function calculateMovementVelocity(
  input: MovementInput,
  speed: number,
): MovementVelocity {
  let x = 0
  let y = 0

  if (input.left) x -= speed
  if (input.right) x += speed
  if (input.up) y -= speed
  if (input.down) y += speed

  if (x !== 0 && y !== 0) {
    const diagonalScale = Math.SQRT1_2
    x *= diagonalScale
    y *= diagonalScale
  }

  return { x, y }
}
