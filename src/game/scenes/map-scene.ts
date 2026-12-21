import Phaser from 'phaser'
import { isInteractionInRange } from '../interaction.ts'
import { calculateMovementVelocity } from '../player-movement.ts'
import { TEST_MAP_CONFIG } from './map-config.ts'
import { SceneKeys } from './scene-keys.ts'

export class MapScene extends Phaser.Scene {
  private player?: Phaser.GameObjects.Rectangle
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys
  private movementKeys?: Record<
    'up' | 'down' | 'left' | 'right',
    Phaser.Input.Keyboard.Key
  >
  private interactionKey?: Phaser.Input.Keyboard.Key
  private readonly signpostPosition = { x: 48, y: 48 }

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

    const groundLayer = map.createLayer(
      TEST_MAP_CONFIG.layerName,
      tileset,
      0,
      0,
    )
    groundLayer?.setCollision([2])
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels)
    this.cameras.main.centerOn(
      TEST_MAP_CONFIG.camera.width / 2,
      TEST_MAP_CONFIG.camera.height / 2,
    )

    this.player = this.add.rectangle(160, 96, 12, 16, 0xf8fafc)
    this.physics.add.existing(this.player)
    const body = this.player.body as Phaser.Physics.Arcade.Body
    body.setCollideWorldBounds(true)
    if (groundLayer) {
      this.physics.add.collider(this.player, groundLayer)
    }
    this.cameras.main.startFollow(this.player, true, 1, 1)

    this.add
      .text(48, 32, 'SIGNPOST', {
        color: '#f8fafc',
        fontFamily: 'monospace',
        fontSize: '8px',
      })
      .setOrigin(0.5)
    this.interactionKey = this.input.keyboard?.addKey('E')

    this.cursors = this.input.keyboard?.createCursorKeys()
    this.movementKeys = this.input.keyboard?.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D',
    }) as Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>
  }

  update(): void {
    if (!this.player) return

    const body = this.player.body as Phaser.Physics.Arcade.Body
    const input = {
      left:
        Boolean(this.cursors?.left.isDown) ||
        Boolean(this.movementKeys?.left.isDown),
      right:
        Boolean(this.cursors?.right.isDown) ||
        Boolean(this.movementKeys?.right.isDown),
      up:
        Boolean(this.cursors?.up.isDown) ||
        Boolean(this.movementKeys?.up.isDown),
      down:
        Boolean(this.cursors?.down.isDown) ||
        Boolean(this.movementKeys?.down.isDown),
    }
    const velocity = calculateMovementVelocity(input, 80)
    body.setVelocity(velocity.x, velocity.y)

    if (
      this.interactionKey?.isDown &&
      isInteractionInRange(
        { x: this.player.x, y: this.player.y },
        this.signpostPosition,
        24,
      )
    ) {
      this.registry.set('interactionTarget', 'signpost')
    }
  }
}
