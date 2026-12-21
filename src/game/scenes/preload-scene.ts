import Phaser from 'phaser'
import { SceneKeys } from './scene-keys.ts'

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Preload)
  }

  preload(): void {
    this.registry.set('preloadComplete', false)
    this.load.image('test-tiles', 'assets/test-tiles.svg')
    this.load.tilemapTiledJSON(
      'test-neighborhood',
      'assets/test-neighborhood.json',
    )
  }

  create(): void {
    this.registry.set('preloadComplete', true)
    this.scene.start(SceneKeys.Title)
  }
}
