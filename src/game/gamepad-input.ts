import type { MovementInput } from './player-movement.ts'

export function getGamepadMovementInput(
  horizontal: number,
  vertical: number,
  deadZone = 0.25,
): MovementInput {
  return {
    left: horizontal < -deadZone,
    right: horizontal > deadZone,
    up: vertical < -deadZone,
    down: vertical > deadZone,
  }
}
