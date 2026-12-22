import Phaser from 'phaser'
import {
  adjustMasterVolume,
  loadGameSettings,
  saveGameSettings,
} from '../settings.ts'
import { SceneKeys } from './scene-keys.ts'

type PausePage = 'menu' | 'settings'

export class PauseScene extends Phaser.Scene {
  private page: PausePage = 'menu'
  private selectedIndex = 0
  private masterVolume = 1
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
    this.masterVolume = loadGameSettings(localStorage).masterVolume
    this.sound.volume = this.masterVolume
    this.add.rectangle(160, 90, 320, 180, 0x020617, 0.78).setInteractive()
    this.add.rectangle(160, 90, 220, 124, 0x0f172a).setStrokeStyle(1, 0x94a3b8)
    this.add
      .text(160, 42, 'PAUSED', {
        color: '#f8fafc',
        fontFamily: 'monospace',
        fontSize: '12px',
      })
      .setOrigin(0.5)
    this.helpText = this.add
      .text(160, 140, 'ARROWS / D-PAD MOVE   A / ENTER SELECT   B / ESC BACK', {
        color: '#94a3b8',
        fontFamily: 'monospace',
        fontSize: '5px',
      })
      .setOrigin(0.5)

    this.input.keyboard?.on('keydown-UP', () => this.moveSelection(-1))
    this.input.keyboard?.on('keydown-W', () => this.moveSelection(-1))
    this.input.keyboard?.on('keydown-DOWN', () => this.moveSelection(1))
    this.input.keyboard?.on('keydown-S', () => this.moveSelection(1))
    this.input.keyboard?.on('keydown-LEFT', () => this.adjustVolume(-1))
    this.input.keyboard?.on('keydown-A', () => this.adjustVolume(-1))
    this.input.keyboard?.on('keydown-RIGHT', () => this.adjustVolume(1))
    this.input.keyboard?.on('keydown-D', () => this.adjustVolume(1))
    this.input.keyboard?.on('keydown-ENTER', () => this.activateSelection())
    this.input.keyboard?.on('keydown-ESC', () => this.goBack())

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
    if (current.left && !this.previousGamepadInput.left) this.adjustVolume(-1)
    if (current.right && !this.previousGamepadInput.right) this.adjustVolume(1)
    if (current.confirm && !this.previousGamepadInput.confirm)
      this.activateSelection()
    if (current.back && !this.previousGamepadInput.back) this.goBack()

    this.previousGamepadInput = current
  }

  private moveSelection(direction: -1 | 1): void {
    const optionCount = this.page === 'menu' ? 3 : 2
    this.selectedIndex =
      (this.selectedIndex + direction + optionCount) % optionCount
    this.renderOptions()
  }

  private adjustVolume(direction: -1 | 1): void {
    if (this.page !== 'settings' || this.selectedIndex !== 0) return

    this.masterVolume = adjustMasterVolume(this.masterVolume, direction)
    this.sound.volume = this.masterVolume
    saveGameSettings(localStorage, { masterVolume: this.masterVolume })
    this.renderOptions()
  }

  private activateSelection(): void {
    if (this.page === 'settings') {
      if (this.selectedIndex === 0) this.adjustVolume(1)
      else this.page = 'menu'
      this.selectedIndex = this.page === 'menu' ? 1 : this.selectedIndex
      this.renderOptions()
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

  private renderOptions(): void {
    this.optionTexts.forEach((text) => text.destroy())
    this.helpText?.setText(
      this.page === 'menu'
        ? 'ARROWS / D-PAD MOVE   A / ENTER SELECT   B / ESC BACK'
        : 'LEFT / RIGHT VOLUME   A / ENTER SELECT   B / ESC BACK',
    )
    const labels =
      this.page === 'menu'
        ? ['RESUME', 'SETTINGS', 'RETURN TO TITLE']
        : [`MASTER VOLUME: ${Math.round(this.masterVolume * 100)}%`, 'BACK']
    this.optionTexts = labels.map((label, index) => {
      const text = this.add
        .text(
          160,
          (this.page === 'menu' ? 69 : 78) + index * 20,
          index === this.selectedIndex ? `> ${label}` : label,
          {
            color: index === this.selectedIndex ? '#f8fafc' : '#cbd5e1',
            fontFamily: 'monospace',
            fontSize: '9px',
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
          this.adjustVolume(pointer.x < 160 ? -1 : 1)
        } else {
          this.activateSelection()
        }
      })
      return text
    })
  }

  private updateOptionStyles(): void {
    const labels =
      this.page === 'menu'
        ? ['RESUME', 'SETTINGS', 'RETURN TO TITLE']
        : [`MASTER VOLUME: ${Math.round(this.masterVolume * 100)}%`, 'BACK']
    this.optionTexts.forEach((text, index) => {
      const label = labels[index]
      if (label === undefined) return
      text.setColor(index === this.selectedIndex ? '#f8fafc' : '#cbd5e1')
      text.setText(index === this.selectedIndex ? `> ${label}` : label)
    })
  }
}
