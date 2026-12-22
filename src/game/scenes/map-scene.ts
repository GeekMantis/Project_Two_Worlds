import Phaser from 'phaser'
import glitchContent from '../../data/glitches.json'
import {
  evaluateGlitchTriggers,
  isGlitchContent,
} from '../../systems/glitch-triggers.ts'
import { loadWorldState, saveWorldState } from '../../systems/save-state.ts'
import { createDefaultWorldState } from '../../systems/world-state.ts'
import type { GlitchDefinition } from '../../types/content.ts'
import { getGamepadMovementInput } from '../gamepad-input.ts'
import { showGlitchEffect } from '../glitch-effects.ts'
import { formatHudText } from '../hud.ts'
import { isInteractionInRange } from '../interaction.ts'
import { calculateMovementVelocity } from '../player-movement.ts'
import { loadGameSettings } from '../settings.ts'
import { REAL_WORLD_MAP_CONFIG } from './map-config.ts'
import { SceneKeys } from './scene-keys.ts'

const LOCATION_COLORS = {
  home: 0x3d6b50,
  workplace: 0x4b5563,
  shop: 0x9a6847,
}

type NeighborhoodLocationType = keyof typeof LOCATION_COLORS
const GLITCH_DEFINITIONS: GlitchDefinition[] = (() => {
  if (!isGlitchContent(glitchContent)) {
    throw new Error('Invalid glitch content')
  }
  return glitchContent
})()

function isNeighborhoodLocationType(
  value: string | undefined,
): value is NeighborhoodLocationType {
  return (
    value !== undefined &&
    Object.prototype.hasOwnProperty.call(LOCATION_COLORS, value)
  )
}

export class MapScene extends Phaser.Scene {
  private player?: Phaser.GameObjects.Rectangle
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys
  private movementKeys?: Record<
    'up' | 'down' | 'left' | 'right',
    Phaser.Input.Keyboard.Key
  >
  private interactionKey?: Phaser.Input.Keyboard.Key
  private readonly signpostPosition = { x: 376, y: 224 }

  constructor() {
    super(SceneKeys.Map)
  }

  create(): void {
    const loadedWorldState = loadWorldState(localStorage)
    const worldState = loadedWorldState ?? createDefaultWorldState()
    const glitchEvaluation = evaluateGlitchTriggers(
      worldState,
      GLITCH_DEFINITIONS,
    )
    if (glitchEvaluation.triggered.length > 0) {
      saveWorldState(localStorage, glitchEvaluation.state)
    }

    const map = this.make.tilemap({ key: REAL_WORLD_MAP_CONFIG.key })
    const tileset = map.addTilesetImage(
      REAL_WORLD_MAP_CONFIG.tilesetName,
      REAL_WORLD_MAP_CONFIG.tilesetKey,
    )

    if (!tileset) {
      throw new Error('Failed to create neighborhood tileset')
    }

    const groundLayer = map.createLayer(
      REAL_WORLD_MAP_CONFIG.layerName,
      tileset,
      0,
      0,
    )
    groundLayer?.setCollision([...REAL_WORLD_MAP_CONFIG.collisionGids])
    const locationLayer = map.getObjectLayer('Locations')
    if (!locationLayer) {
      throw new Error('Neighborhood map is missing its Locations layer')
    }
    for (const location of locationLayer.objects) {
      if (
        !location.name ||
        !isNeighborhoodLocationType(location.type) ||
        typeof location.x !== 'number' ||
        typeof location.y !== 'number' ||
        typeof location.width !== 'number' ||
        typeof location.height !== 'number' ||
        location.width <= 0 ||
        location.height <= 0
      ) {
        throw new Error('Invalid neighborhood location in map')
      }
      const centerX = location.x + location.width / 2
      const centerY = location.y + location.height / 2
      const depth = location.y + location.height
      this.add
        .rectangle(
          centerX,
          centerY,
          location.width,
          location.height,
          LOCATION_COLORS[location.type],
        )
        .setStrokeStyle(2, 0xf8fafc)
        .setDepth(depth)
      this.add
        .rectangle(centerX, location.y + location.height - 8, 10, 12, 0xd6c3a2)
        .setDepth(depth + 1)
      this.add
        .text(centerX, centerY, location.name, {
          color: '#f8fafc',
          fontFamily: 'monospace',
          fontSize: '8px',
          backgroundColor: '#0f172a',
          padding: { x: 3, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(depth + 2)
    }
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels)
    this.cameras.main.centerOn(map.widthInPixels / 2, map.heightInPixels / 2)

    this.player = this.add.rectangle(
      REAL_WORLD_MAP_CONFIG.playerStart.x,
      REAL_WORLD_MAP_CONFIG.playerStart.y,
      12,
      16,
      0xf8fafc,
    )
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
      .text(376, 208, 'OLD TOWN', {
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
      .text(316, 4, formatHudText(glitchEvaluation.state), {
        color: '#f8fafc',
        fontFamily: 'monospace',
        fontSize: '8px',
        backgroundColor: '#0f172a',
        lineSpacing: 2,
      })
      .setOrigin(1, 0)
      .setPadding(4)
      .setScrollFactor(0)
      .setDepth(1000)

    glitchEvaluation.triggered.forEach((event, index) => {
      showGlitchEffect(this, event, index * 2500)
    })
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
