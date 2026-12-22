import Phaser from 'phaser'
import { loadWorldState } from '../../systems/save-state.ts'
import { createDefaultWorldState } from '../../systems/world-state.ts'
import { getGamepadMovementInput } from '../gamepad-input.ts'
import { formatHudText } from '../hud.ts'
import { isInteractionInRange } from '../interaction.ts'
import { calculateMovementVelocity } from '../player-movement.ts'
import { loadGameSettings } from '../settings.ts'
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
    this.sound.volume = loadGameSettings(localStorage).masterVolume
    this.input.keyboard?.on('keydown-ESC', () => {
      this.scene.pause()
      this.scene.launch(SceneKeys.Pause)
    })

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

    this.add
      .text(
        316,
        4,
        formatHudText(
          loadWorldState(localStorage) ?? createDefaultWorldState(),
        ),
        {
          color: '#f8fafc',
          fontFamily: 'monospace',
          fontSize: '8px',
          backgroundColor: '#0f172a',
          lineSpacing: 2,
        },
      )
      .setOrigin(1, 0)
      .setPadding(4)
      .setScrollFactor(0)
      .setDepth(1000)
  }

  update(): void {
    if (!this.player) return

    const body = this.player.body as Phaser.Physics.Arcade.Body
    const pad = this.input.gamepad?.getPad(0)
    const padInput = getGamepadMovementInput(
      pad?.axes[0]?.getValue() ?? 0,
      pad?.axes[1]?.getValue() ?? 0,
    )
    const input = {
      left:
        Boolean(this.cursors?.left.isDown) ||
        Boolean(this.movementKeys?.left.isDown) ||
        padInput.left,
      right:
        Boolean(this.cursors?.right.isDown) ||
        Boolean(this.movementKeys?.right.isDown) ||
        padInput.right,
      up:
        Boolean(this.cursors?.up.isDown) ||
        Boolean(this.movementKeys?.up.isDown) ||
        padInput.up,
      down:
        Boolean(this.cursors?.down.isDown) ||
        Boolean(this.movementKeys?.down.isDown) ||
        padInput.down,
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
