import Phaser from 'phaser'
import { SceneKeys } from './scene-keys.ts'

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot)
  }

  create(): void {
    this.registry.set('bootComplete', true)
    this.scene.start(SceneKeys.Preload)
  }
}
