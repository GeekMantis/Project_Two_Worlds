import type Phaser from 'phaser'

export function createGameConfig(parent: string): Phaser.Types.Core.GameConfig {
  return {
    parent,
    width: 320,
    height: 180,
    backgroundColor: '#101827',
    pixelArt: true,
    roundPixels: true,
  }
}
