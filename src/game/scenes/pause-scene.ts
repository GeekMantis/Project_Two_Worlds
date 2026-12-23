import Phaser from 'phaser'
import { announceAudioCue, announceGameStatus } from '../accessible-ui.ts'
import { getPlaceholderAudio } from '../audio.ts'
import {
  adjustMasterVolume,
  DEFAULT_GAME_SETTINGS,
  loadGameSettings,
  saveGameSettings,
  type GameSettings,
} from '../settings.ts'
import { SceneKeys } from './scene-keys.ts'

type PausePage = 'menu' | 'settings'
type AccessibilitySetting = Exclude<keyof GameSettings, 'masterVolume'>

const ACCESSIBILITY_SETTINGS: AccessibilitySetting[] = [
  'largeText',
  'highContrast',
  'reducedMotion',
  'subtitles',
  'visualSoundCues',
]

export class PauseScene extends Phaser.Scene {
  private page: PausePage = 'menu'
  private selectedIndex = 0
  private settings: GameSettings = { ...DEFAULT_GAME_SETTINGS }
  private helpText?: Phaser.GameObjects.Text
  private optionTexts: Phaser.GameObjects.Text[] = []
  private previousGamepadInput = {
    up: false,
    down: false,
    left: false,
    right: false,
    confirm: false,
    back: false,
  }

  constructor() {
    super(SceneKeys.Pause)
  }

  create(): void {
    this.page = 'menu'
    this.selectedIndex = 0
    this.previousGamepadInput = {
      up: false,
      down: false,
      left: false,
      right: false,
      confirm: false,
      back: false,
    }
    this.settings = loadGameSettings(localStorage)
    this.sound.volume = this.settings.masterVolume
    getPlaceholderAudio().setMasterVolume(this.settings.masterVolume)
    this.events.once('shutdown', () =>
      this.input.keyboard?.removeAllListeners(),
    )

    this.add.rectangle(160, 90, 320, 180, 0x020617, 0.82).setInteractive()
    this.add
      .rectangle(160, 91, 246, 156, 0x0f172a)
      .setStrokeStyle(2, this.settings.highContrast ? 0xffffff : 0x64748b)
    this.add.rectangle(160, 49, 246, 2, 0xfbbf24)
    this.add
      .text(160, 31, 'PAUSED', {
        color: this.settings.highContrast ? '#ffffff' : '#f8fafc',
        fontFamily: 'monospace',
        fontSize: this.settings.largeText ? '13px' : '11px',
      })
      .setOrigin(0.5)
    this.helpText = this.add
      .text(160, 161, 'ARROWS / D-PAD MOVE   A / ENTER SELECT   B / ESC BACK', {
        color: this.settings.highContrast ? '#ffffff' : '#cbd5e1',
        fontFamily: 'monospace',
        fontSize: this.settings.largeText ? '6px' : '5px',
      })
      .setOrigin(0.5)

    this.input.keyboard?.on('keydown-UP', () => this.moveSelection(-1))
    this.input.keyboard?.on('keydown-W', () => this.moveSelection(-1))
    this.input.keyboard?.on('keydown-DOWN', () => this.moveSelection(1))
    this.input.keyboard?.on('keydown-S', () => this.moveSelection(1))
    this.input.keyboard?.on('keydown-LEFT', () => this.adjustSetting(-1))
    this.input.keyboard?.on('keydown-A', () => this.adjustSetting(-1))
    this.input.keyboard?.on('keydown-RIGHT', () => this.adjustSetting(1))
    this.input.keyboard?.on('keydown-D', () => this.adjustSetting(1))
    this.input.keyboard?.on('keydown-ENTER', () => this.activateSelection())
    const goBackFromKeyboard = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') this.goBack()
    }
    window.addEventListener('keydown', goBackFromKeyboard)
    this.events.once('shutdown', () =>
      window.removeEventListener('keydown', goBackFromKeyboard),
    )

    this.renderOptions()
  }

  update(): void {
    const pad = this.input.gamepad?.getPad(0)
    const current = {
      up: Boolean(pad?.up || (pad?.leftStick.y ?? 0) < -0.5),
      down: Boolean(pad?.down || (pad?.leftStick.y ?? 0) > 0.5),
      left: Boolean(pad?.left || (pad?.leftStick.x ?? 0) < -0.5),
      right: Boolean(pad?.right || (pad?.leftStick.x ?? 0) > 0.5),
      confirm: Boolean(pad?.A),
      back: Boolean(pad?.B),
    }

    if (current.up && !this.previousGamepadInput.up) this.moveSelection(-1)
    if (current.down && !this.previousGamepadInput.down) this.moveSelection(1)
    if (current.left && !this.previousGamepadInput.left) this.adjustSetting(-1)
    if (current.right && !this.previousGamepadInput.right) this.adjustSetting(1)
    if (current.confirm && !this.previousGamepadInput.confirm)
      this.activateSelection()
    if (current.back && !this.previousGamepadInput.back) this.goBack()

    this.previousGamepadInput = current
  }

  private moveSelection(direction: -1 | 1): void {
    const optionCount =
      this.page === 'menu' ? 3 : ACCESSIBILITY_SETTINGS.length + 2
    this.selectedIndex =
      (this.selectedIndex + direction + optionCount) % optionCount
    getPlaceholderAudio().playEffect('ui-move', this.settings.masterVolume)
    this.renderOptions()
  }

  private adjustSetting(direction: -1 | 1): void {
    if (this.page !== 'settings') return
    if (this.selectedIndex === 0) {
      this.settings = {
        ...this.settings,
        masterVolume: adjustMasterVolume(this.settings.masterVolume, direction),
      }
      this.sound.volume = this.settings.masterVolume
      getPlaceholderAudio().setMasterVolume(this.settings.masterVolume)
      this.persistSettings()
      this.renderOptions()
      return
    }

    const accessibilitySetting = ACCESSIBILITY_SETTINGS[this.selectedIndex - 1]
    if (!accessibilitySetting) return
    this.settings = {
      ...this.settings,
      [accessibilitySetting]: !this.settings[accessibilitySetting],
    }
    this.persistSettings()
    getPlaceholderAudio().playEffect('ui-confirm', this.settings.masterVolume)
    this.renderOptions()
  }

  private activateSelection(): void {
    getPlaceholderAudio().playEffect('ui-confirm', this.settings.masterVolume)
    if (this.page === 'settings') {
      if (this.selectedIndex === 0) this.adjustSetting(1)
      else if (this.selectedIndex <= ACCESSIBILITY_SETTINGS.length)
        this.adjustSetting(1)
      else {
        this.page = 'menu'
        this.selectedIndex = 1
        this.renderOptions()
      }
      return
    }

    if (this.selectedIndex === 0) {
      this.scene.stop()
      this.scene.resume(SceneKeys.Map)
    } else if (this.selectedIndex === 1) {
      this.page = 'settings'
      this.selectedIndex = 0
      this.renderOptions()
    } else {
      this.scene.stop(SceneKeys.Map)
      this.scene.start(SceneKeys.Title)
    }
  }

  private goBack(): void {
    if (this.page === 'settings') {
      this.page = 'menu'
      this.selectedIndex = 1
      this.renderOptions()
    } else {
      this.selectedIndex = 0
      this.activateSelection()
    }
  }

  private persistSettings(): void {
    saveGameSettings(localStorage, this.settings)
  }

  private getLabels(): string[] {
    if (this.page === 'menu')
      return ['RESUME', 'ACCESSIBILITY & AUDIO', 'RETURN TO TITLE']

    return [
      `MASTER VOLUME: ${Math.round(this.settings.masterVolume * 100)}%`,
      `TEXT SIZE: ${this.settings.largeText ? 'LARGE' : 'NORMAL'}`,
      `HIGH CONTRAST: ${this.settings.highContrast ? 'ON' : 'OFF'}`,
      `REDUCED MOTION: ${this.settings.reducedMotion ? 'ON' : 'OFF'}`,
      `SUBTITLES: ${this.settings.subtitles ? 'ON' : 'OFF'}`,
      `VISUAL SOUND CUES: ${this.settings.visualSoundCues ? 'ON' : 'OFF'}`,
      'BACK',
    ]
  }

  private renderOptions(): void {
    this.optionTexts.forEach((text) => text.destroy())
    this.helpText?.setText(
      this.page === 'menu'
        ? 'ARROWS / D-PAD MOVE   A / ENTER SELECT   B / ESC BACK'
        : 'ARROWS / D-PAD CHANGE   A / ENTER TOGGLE   B / ESC BACK',
    )
    const labels = this.getLabels()
    this.optionTexts = labels.map((label, index) => {
      const text = this.add
        .text(
          160,
          (this.page === 'menu' ? 72 : 54) +
            index * (this.page === 'menu' ? 20 : 14),
          index === this.selectedIndex ? `> ${label}` : label,
          {
            color:
              index === this.selectedIndex
                ? this.settings.highContrast
                  ? '#ffff00'
                  : '#f8fafc'
                : this.settings.highContrast
                  ? '#ffffff'
                  : '#cbd5e1',
            fontFamily: 'monospace',
            fontSize: this.settings.largeText ? '8px' : '7px',
          },
        )
        .setOrigin(0.5)
        .setInteractive()
      text.on('pointerover', () => {
        this.selectedIndex = index
        this.updateOptionStyles()
      })
      text.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        this.selectedIndex = index
        if (this.page === 'settings' && index === 0) {
          this.adjustSetting(pointer.x < 160 ? -1 : 1)
        } else if (
          this.page === 'settings' &&
          index <= ACCESSIBILITY_SETTINGS.length
        ) {
          this.adjustSetting(1)
        } else {
          this.activateSelection()
        }
      })
      return text
    })
    this.updateOptionStyles()
  }

  private updateOptionStyles(): void {
    const labels = this.getLabels()
    this.optionTexts.forEach((text, index) => {
      const label = labels[index]
      if (label === undefined) return
      text.setColor(
        index === this.selectedIndex
          ? this.settings.highContrast
            ? '#ffff00'
            : '#f8fafc'
          : this.settings.highContrast
            ? '#ffffff'
            : '#cbd5e1',
      )
      text.setText(index === this.selectedIndex ? `> ${label}` : label)
    })
    const selectedLabel = labels[this.selectedIndex]
    if (selectedLabel) {
      announceGameStatus(
        `${selectedLabel}. ${this.page === 'settings' ? 'Accessibility and audio settings.' : 'Pause menu.'}`,
      )
      announceAudioCue(
        this.settings.visualSoundCues,
        this.page === 'settings' ? selectedLabel : `Selected ${selectedLabel}`,
      )
    }
  }
}
