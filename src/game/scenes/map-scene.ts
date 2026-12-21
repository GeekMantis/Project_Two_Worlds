import Phaser from 'phaser'
import { TEST_MAP_CONFIG } from './map-config.ts'
import { SceneKeys } from './scene-keys.ts'

export class MapScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Map)
  }

  create(): void {
    const map = this.make.tilemap({ key: TEST_MAP_CONFIG.key })
    const tileset = map.addTilesetImage(
      TEST_MAP_CONFIG.tilesetName,
      TEST_MAP_CONFIG.tilesetKey,
    )

    if (!tileset) {
      throw new Error('Failed to create test neighborhood tileset')
    }

    map.createLayer(TEST_MAP_CONFIG.layerName, tileset, 0, 0)
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels)
    this.cameras.main.centerOn(
      TEST_MAP_CONFIG.camera.width / 2,
      TEST_MAP_CONFIG.camera.height / 2,
    )
  }
}
