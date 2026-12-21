import Phaser from 'phaser'
import { SceneKeys } from './scene-keys.ts'

export class TitleScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Title)
  }

  create(): void {
    this.add
      .text(160, 90, 'PROJECT TWO WORLDS', {
        color: '#f8fafc',
        fontFamily: 'monospace',
        fontSize: '12px',
      })
      .setOrigin(0.5)
  }
}
