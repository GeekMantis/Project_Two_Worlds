import Phaser from 'phaser'
import { SceneKeys } from './scene-keys.ts'

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Preload)
  }

  preload(): void {
    this.registry.set('preloadComplete', false)
  }

  create(): void {
    this.registry.set('preloadComplete', true)
    this.scene.start(SceneKeys.Title)
  }
}
