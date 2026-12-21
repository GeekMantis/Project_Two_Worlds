import Phaser from 'phaser'
import { createGameConfig } from './game-config.ts'

export function createGame(parent: string): Phaser.Game {
  return new Phaser.Game({
    ...createGameConfig(parent),
    type: Phaser.AUTO,
    scene: {
      create() {
        this.add
          .text(160, 90, 'PROJECT TWO WORLDS', {
            color: '#f8fafc',
            fontFamily: 'monospace',
            fontSize: '12px',
          })
          .setOrigin(0.5)
      },
    },
  })
}
