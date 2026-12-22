import Phaser from 'phaser'
import { createGameConfig } from './game-config.ts'
import { applyIntegerPixelScale } from './pixel-scaling.ts'
import { BootScene } from './scenes/boot-scene.ts'
import { CharacterCreationScene } from './scenes/character-creation-scene.ts'
import { MapScene } from './scenes/map-scene.ts'
import { PauseScene } from './scenes/pause-scene.ts'
import { PreloadScene } from './scenes/preload-scene.ts'
import { TitleScene } from './scenes/title-scene.ts'

export function createGame(parent: string): Phaser.Game {
  const game = new Phaser.Game({
    ...createGameConfig(parent),
    type: Phaser.AUTO,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        debug: false,
      },
    },
    input: {
      gamepad: true,
    },
    scene: [
      BootScene,
      PreloadScene,
      TitleScene,
      CharacterCreationScene,
      MapScene,
      PauseScene,
    ],
  })

  const resizeCanvas = (): void => {
    applyIntegerPixelScale(game.canvas, window.innerWidth, window.innerHeight)
  }

  game.events.once(Phaser.Core.Events.READY, resizeCanvas)
  window.addEventListener('resize', resizeCanvas)
  return game
}
