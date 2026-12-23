import Phaser from 'phaser'
import glitchContent from '../../data/glitches.json'
import portalContent from '../../data/portals.json'
import {
  getCompanionDefinitions,
  initializeCompanions,
  joinCompanion,
  reactCompanion,
} from '../../systems/companions.ts'
import {
  completeRealWorldPuzzleAction,
  getCrossWorldPuzzles,
} from '../../systems/cross-world-puzzles.ts'
import { getFantasyMap } from '../../systems/fantasy-maps.ts'
import {
  evaluateGlitchTriggers,
  isGlitchContent,
} from '../../systems/glitch-triggers.ts'
import {
  isPortalContent,
  returnThroughStablePortal,
  useButterflyPortal,
} from '../../systems/portals.ts'
import { loadWorldState, saveWorldState } from '../../systems/save-state.ts'
import { createDefaultWorldState } from '../../systems/world-state.ts'
import type { GlitchDefinition } from '../../types/content.ts'
import { announceAudioCue, announceGameStatus } from '../accessible-ui.ts'
import { getPlaceholderAudio } from '../audio.ts'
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
  private hudText?: Phaser.GameObjects.Text
  private interactionKey?: Phaser.Input.Keyboard.Key
  private signpostPosition = { x: 376, y: 224 }

  constructor() {
    super(SceneKeys.Map)
  }

  create(): void {
    const loadedWorldState = loadWorldState(localStorage)
    const worldState = initializeCompanions(
      loadedWorldState ?? createDefaultWorldState(),
      getCompanionDefinitions(),
    )
    if (!loadedWorldState || !loadedWorldState.companions.mara) {
      saveWorldState(localStorage, worldState)
    }
    const glitchEvaluation = evaluateGlitchTriggers(
      worldState,
      GLITCH_DEFINITIONS,
    )
    if (glitchEvaluation.triggered.length > 0) {
      saveWorldState(localStorage, glitchEvaluation.state)
    }

    const isFantasy = worldState.currentWorld === 'asterra'
    const settings = loadGameSettings(localStorage)
    const puzzle = getCrossWorldPuzzles()[0]!
    const companion = getCompanionDefinitions()[0]!
    if (!isPortalContent(portalContent))
      throw new Error('Invalid portal content')
    const portal = portalContent[0]!
    this.signpostPosition = isFantasy ? { x: 120, y: 56 } : { x: 376, y: 224 }

    const map = !isFantasy
      ? this.make.tilemap({ key: REAL_WORLD_MAP_CONFIG.key })
      : undefined
    const tileset = map
      ? map.addTilesetImage(
          REAL_WORLD_MAP_CONFIG.tilesetName,
          REAL_WORLD_MAP_CONFIG.tilesetKey,
        )
      : undefined

    if (map && !tileset) {
      throw new Error('Failed to create neighborhood tileset')
    }

    const groundLayer =
      map && tileset
        ? map.createLayer(REAL_WORLD_MAP_CONFIG.layerName, tileset, 0, 0)
        : null
    groundLayer?.setCollision([...REAL_WORLD_MAP_CONFIG.collisionGids])
    const locationLayer = map?.getObjectLayer('Locations')
    if (map && !locationLayer) {
      throw new Error('Neighborhood map is missing its Locations layer')
    }
    for (const location of isFantasy ? [] : locationLayer.objects) {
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
    let fantasyWalls: Phaser.Physics.Arcade.StaticGroup | undefined
    let fantasyStart = { x: 24, y: 24 }
    if (isFantasy) {
      const fantasyMap = getFantasyMap('ashen-archive-dungeon')
      if (!fantasyMap) throw new Error('Missing Ashen Archive map')
      fantasyWalls = this.physics.add.staticGroup()
      fantasyStart = {
        x:
          fantasyMap.playerStart.x * fantasyMap.tileSize +
          fantasyMap.tileSize / 2,
        y:
          fantasyMap.playerStart.y * fantasyMap.tileSize +
          fantasyMap.tileSize / 2,
      }
      this.cameras.main.setBackgroundColor('#292044')
      fantasyMap.terrain.forEach((row, y) =>
        [...row].forEach((tile, x) => {
          const cell = this.add.rectangle(
            x * 16 + 8,
            y * 16 + 8,
            15,
            15,
            tile === '#' ? 0x383052 : 0x766683,
          )
          if (tile === '#') fantasyWalls?.add(cell)
        }),
      )
      const door = this.add.rectangle(
        120,
        56,
        12,
        16,
        worldState.puzzles[puzzle.id]?.fantasyDoorOpen ? 0x62d49a : 0xb54b54,
      )
      if (!worldState.puzzles[puzzle.id]?.fantasyDoorOpen)
        fantasyWalls.add(door)
      this.add.text(
        145,
        52,
        worldState.puzzles[puzzle.id]?.fantasyDoorOpen
          ? 'DOOR OPEN'
          : 'DOOR SEALED',
        {
          color: '#ffffff',
          fontFamily: 'monospace',
          fontSize: '8px',
        },
      )
    }
    const width = isFantasy ? 320 : (map?.widthInPixels ?? 320)
    const height = isFantasy ? 180 : (map?.heightInPixels ?? 384)
    this.physics.world.setBounds(0, 0, width, height)
    this.cameras.main.setBounds(0, 0, width, height)
    this.cameras.main.centerOn(width / 2, height / 2)

    this.player = this.add.rectangle(
      isFantasy ? fantasyStart.x : REAL_WORLD_MAP_CONFIG.playerStart.x,
      isFantasy ? fantasyStart.y : REAL_WORLD_MAP_CONFIG.playerStart.y,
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
    if (fantasyWalls) this.physics.add.collider(this.player, fantasyWalls)
    this.cameras.main.startFollow(this.player, true, 1, 1)
    this.sound.volume = settings.masterVolume
    const audio = getPlaceholderAudio()
    audio.startMusic(
      isFantasy ? 'asterra' : 'real-world',
      settings.masterVolume,
    )
    const pauseFromKeyboard = (event: KeyboardEvent): void => {
      if (
        event.key !== 'Escape' ||
        event.repeat ||
        this.scene.isPaused() ||
        !this.scene.isActive()
      )
        return
      event.preventDefault()
      audio.playEffect('ui-confirm', settings.masterVolume)
      this.scene.pause()
      this.scene.launch(SceneKeys.Pause)
    }
    window.addEventListener('keydown', pauseFromKeyboard)
    this.events.once('shutdown', () =>
      window.removeEventListener('keydown', pauseFromKeyboard),
    )
    const refreshSettings = (): void => {
      Object.assign(settings, loadGameSettings(localStorage))
      this.sound.volume = settings.masterVolume
      audio.setMasterVolume(settings.masterVolume)
      this.hudText?.setStyle({
        color: settings.highContrast ? '#ffffff' : '#f8fafc',
        fontSize: settings.largeText ? '9px' : '8px',
        backgroundColor: settings.highContrast ? '#000000' : '#0f172a',
      })
      announceGameStatus(
        `${isFantasy ? 'Asterra' : 'Old Town'} map. Settings applied.`,
      )
    }
    this.events.on('resume', refreshSettings)
    this.events.once('shutdown', () =>
      this.events.off('resume', refreshSettings),
    )

    if (!isFantasy)
      this.add
        .text(376, 208, 'OLD TOWN', {
          color: '#f8fafc',
          fontFamily: 'monospace',
          fontSize: '8px',
        })
        .setOrigin(0.5)

    const message = this.add
      .text(4, 130, '', {
        color: '#ffffff',
        fontFamily: 'monospace',
        fontSize: settings.largeText ? '9px' : '8px',
        backgroundColor: '#0f172a',
        wordWrap: { width: 310 },
      })
      .setScrollFactor(0)
      .setDepth(1001)
      .setPadding(3)

    const describe = (state: typeof worldState, notice = ''): void => {
      const member = state.companions[companion.id]!
      const traits = Object.values(member.traits).join('/')
      const description = [
        notice,
        isFantasy
          ? 'E: inspect door  B: return to Old Town'
          : 'At OLD TOWN: E repair  R recruit  P portal',
        'H support/amends  K break promise  L safety failure',
        `${companion.name}: ${member.status} ${traits} L${member.loyalty} T${member.trust} S${member.safety}`,
      ]
        .filter(Boolean)
        .join('\n')
      message.setText(description)
      announceGameStatus(
        `${isFantasy ? 'Asterra' : 'Old Town'} map. ${notice || 'Explore and interact using the on-screen controls.'}`,
      )
    }
    describe(glitchEvaluation.state)

    const handleAction = (event: KeyboardEvent): void => {
      const key = event.key.toLowerCase()
      if (
        !['e', 'r', 'p', 'h', 'k', 'l', 'b'].includes(key) ||
        event.repeat ||
        !this.player ||
        !isInteractionInRange(
          { x: this.player.x, y: this.player.y },
          this.signpostPosition,
          32,
        )
      )
        return
      let state = loadWorldState(localStorage) ?? worldState
      try {
        let notice = ''
        if (key === 'e' && !isFantasy) {
          state = completeRealWorldPuzzleAction(state, puzzle)
          notice = 'Relay repaired; the Archive door opens.'
        } else if (key === 'e' && isFantasy) {
          notice = state.puzzles[puzzle.id]?.fantasyDoorOpen
            ? 'The Archive door is open.'
            : 'The Archive door is sealed.'
        } else if (key === 'r') {
          state = joinCompanion(state, companion)
          notice = `${companion.name} joined the party.`
        } else if (key === 'h') {
          state = reactCompanion(
            state,
            companion,
            state.companions[companion.id]?.status === 'left'
              ? 'make-amends'
              : 'support',
          )
          notice = 'You followed through for Mara.'
        } else if (key === 'k' || key === 'l') {
          state = reactCompanion(
            state,
            companion,
            key === 'k' ? 'broken-promise' : 'safety-failure',
          )
          notice =
            state.companions[companion.id]?.status === 'left'
              ? 'Mara left. Make amends, then recruit again.'
              : 'Mara feels less safe.'
        } else if (key === 'p' && !isFantasy) {
          state = useButterflyPortal(state, portal)
          saveWorldState(localStorage, state)
          audio.playEffect('portal', settings.masterVolume)
          announceAudioCue(settings.visualSoundCues, 'Portal travel')
          this.scene.restart()
          return
        } else if (key === 'b' && isFantasy) {
          state = returnThroughStablePortal(state)
          saveWorldState(localStorage, state)
          audio.playEffect('portal', settings.masterVolume)
          announceAudioCue(settings.visualSoundCues, 'Portal travel')
          this.scene.restart()
          return
        } else return
        saveWorldState(localStorage, state)
        audio.playEffect('ui-confirm', settings.masterVolume)
        describe(state, notice)
        announceAudioCue(settings.visualSoundCues, notice || 'World action')
      } catch (error) {
        describe(
          state,
          error instanceof Error ? error.message : 'Action unavailable',
        )
      }
    }
    this.input.keyboard?.on('keydown', handleAction)
    this.events.once('shutdown', () =>
      this.input.keyboard?.off('keydown', handleAction),
    )
    this.interactionKey = this.input.keyboard?.addKey('E')

    this.cursors = this.input.keyboard?.createCursorKeys()
    this.movementKeys = this.input.keyboard?.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D',
    }) as Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>

    this.hudText = this.add
      .text(316, 4, formatHudText(glitchEvaluation.state), {
        color: '#f8fafc',
        fontFamily: 'monospace',
        fontSize: settings.largeText ? '9px' : '8px',
        backgroundColor: settings.highContrast ? '#000000' : '#0f172a',
        lineSpacing: 2,
      })
      .setOrigin(1, 0)
      .setPadding(4)
      .setScrollFactor(0)
      .setDepth(1000)

    if (!settings.reducedMotion) {
      glitchEvaluation.triggered.forEach((event, index) => {
        showGlitchEffect(this, event, index * 2500)
      })
    }
  }

  update(): void {
    if (!this.player?.body) return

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
