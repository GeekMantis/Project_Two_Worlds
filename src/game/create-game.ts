import Phaser from 'phaser'
import { createGameConfig } from './game-config.ts'
import { BootScene } from './scenes/boot-scene.ts'
import { MapScene } from './scenes/map-scene.ts'
import { PreloadScene } from './scenes/preload-scene.ts'
import { TitleScene } from './scenes/title-scene.ts'

export function createGame(parent: string): Phaser.Game {
  return new Phaser.Game({
    ...createGameConfig(parent),
    type: Phaser.AUTO,
    scene: [BootScene, PreloadScene, TitleScene, MapScene],
  })
}
