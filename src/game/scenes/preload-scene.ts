import Phaser from 'phaser'
import { SceneKeys } from './scene-keys.ts'

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Preload)
  }

  preload(): void {
    this.registry.set('preloadComplete', false)
    this.load.image('neighborhood-tiles', 'assets/neighborhood-tiles.svg')
    this.load.tilemapTiledJSON(
      'real-world-neighborhood',
      'assets/real-world-neighborhood.json',
    )
  }

  create(): void {
    this.registry.set('preloadComplete', true)
    this.scene.start(SceneKeys.Title)
  }
}
